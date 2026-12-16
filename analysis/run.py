"""Rebuild the static dashboard from the original Kaggle archive."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import roc_auc_score, average_precision_score
from prophet import Prophet
import os
import prophet
if os.name == "nt":
    tbb = next(Path(prophet.__file__).parent.rglob("tbb.dll"), None)
    if tbb:
        os.environ["PATH"] = str(tbb.parent) + os.pathsep + os.environ["PATH"]
from xgboost import XGBClassifier
from mlxtend.frequent_patterns import apriori

archive = ZipFile(sys.argv[1])
def read(name):
    return pd.read_csv(archive.open(name+".csv"))

end = pd.Timestamp("2018-08-24")
day = pd.Timedelta(days=1)
customers = read("olist_customers_dataset")
orders = read("olist_orders_dataset").query("order_status == 'delivered'").copy()
orders["date"] = pd.to_datetime(orders.order_purchase_timestamp).dt.normalize()
orders = orders[orders.date <= end].merge(customers, on="customer_id")
items = read("olist_order_items_dataset").merge(orders[["order_id","date"]],on="order_id")
orders = orders.merge(items.groupby("order_id").price.sum().rename("value"),on="order_id")
products = read("olist_products_dataset").merge(read("product_category_name_translation"), how="left")
items = items.merge(products[["product_id","product_category_name_english"]],on="product_id")
items["category"] = items.product_category_name_english.fillna("other").str.replace("_"," ").str.title()
daily = orders.groupby("date").agg(sales=("value","sum"),count=("value","size"),buyers=("customer_unique_id","nunique")).asfreq("D",fill_value=0)
daily["avg"] = daily.sales.div(daily["count"]).fillna(0)
data = {"end":str(end.date()),"periods":{}}

def metrics(o):
    return [round(o.value.sum(),2),len(o),o.customer_unique_id.nunique(),round(o.value.mean(),2)]

for n in (30,90,180):
    now = orders[orders.date > end-day*n]
    prev = orders[(orders.date > end-day*2*n)&(orders.date <= end-day*n)]
    cats = items[items.date > end-day*n].groupby("category").price.sum().sort_values(ascending=False)
    states = now.groupby("customer_state").value.sum().sort_values(ascending=False)
    data["periods"][n] = dict(now=metrics(now),prev=metrics(prev),cats=cats.round(2).to_dict(),states=states.round(2).to_dict())
data["daily"]=daily.tail(360).round(2).values.tolist()

def predict(series):
    model = Prophet(yearly_seasonality=False,weekly_seasonality=True,daily_seasonality=False,interval_width=.8)
    model.fit(pd.DataFrame({"ds":series.index,"y":series.values}),seed=12)
    future = model.make_future_dataframe(periods=30,include_history=False)
    return model.predict(future)[["yhat","yhat_lower","yhat_upper"]].clip(lower=0).round(2).values

np.random.seed(12)
sales = daily.sales.loc["2017-01-01":]
hold = predict(sales.iloc[:-30])[:,0]
actual = sales.values[-30:]
data["forecast"]=predict(sales).tolist()
data["wape"]=100*abs(hold-actual).sum()/actual.sum()
data["baseline"]=100*abs(np.resize(sales.values[-37:-30],30)-actual).sum()/actual.sum()

def rfm(t):
    o = orders[orders.date<=t]
    x = o.groupby("customer_unique_id").agg(R=("date","max"),F=("value","size"),M=("value","sum"))
    x.R = (t-x.R).dt.days
    return x

def cohort(t):
    x=rfm(t)
    x=x[x.R<90]
    future=orders[(orders.date>t)&(orders.date<=t+90*day)]
    return x,x.index.isin(future.customer_unique_id).astype(int)

train,y=cohort(pd.Timestamp("2018-02-01"))
test,yt=cohort(pd.Timestamp("2018-05-15"))
model=XGBClassifier(n_estimators=70,max_depth=3,learning_rate=.08,random_state=12,n_jobs=2)
model.fit(train,y)
p=model.predict_proba(test)[:,1]
data["validation"]=dict(auc=roc_auc_score(yt,p),ap=average_precision_score(yt,p),rate=yt.mean(),n=len(test),risk=float(1-p.mean()))
x=rfm(end)
z=StandardScaler().fit_transform(np.log1p(x))
labels=KMeans(n_clusters=4,random_state=12,n_init=15).fit_predict(z)
active=x[x.R<90].copy()
active["risk"]=1-model.predict_proba(active)[:,1]
active["cluster"]=labels[x.R<90]
data["segments"]=[]
for k,g in x.groupby(labels):
    a=active[active.cluster==k]
    row=dict(n=len(g),r=float(g.R.mean()),f=float(g.F.mean()),m=float(g.M.mean()),active=len(a),risk=float(a.risk.mean()) if len(a) else None)
    data["segments"].append(row)
data["risk"]=float(active.risk.mean())

# Apriori with one presence flag per product category per order
basket=pd.crosstab(items.order_id,items.category).gt(0)
freq=apriori(basket,min_support=.00015,use_colnames=True,max_len=2)
rates=basket.mean()
pairs=[]
for _,row in freq.iterrows():
    if len(row.itemsets)!=2: continue
    a,b=sorted(row.itemsets,key=lambda col:rates[col])
    s=row.support
    pairs.append([a,b,round(s*len(basket)),s,s/rates[a],s/rates[b],s/(rates[a]*rates[b])])
data["pairs"]=sorted(pairs,key=lambda pair:-pair[2])
data["orders"]=len(basket)
# Sparse two-level Apriori for anonymized products
from collections import Counter
from itertools import combinations
unique=items.drop_duplicates(["order_id","product_id"])
counts=unique.product_id.value_counts()
labels=unique.set_index("product_id").category.to_dict()
candidates=unique[unique.product_id.isin(counts[counts>=5].index)]
joint=Counter(pair for _,ids in candidates.groupby("order_id").product_id
              for pair in combinations(sorted(ids),2))
def product(code):
    return labels[code]+" · "+code[:7].upper()
data["products"]=[[product(a),product(b),c,c/len(basket),c/counts[a],c/counts[b],
                   c*len(basket)/(counts[a]*counts[b])]
                  for (a,b),c in joint.most_common() if c>=5]
data["start"]=str(orders.date.min().date())
assert sum(g["n"] for g in data["segments"])==orders.customer_unique_id.nunique()
assert len(pairs)>0 and len(data["forecast"])==30
out=Path(__file__).resolve().parents[1]/"public"/"report.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(data,allow_nan=False,separators=(",",":")),encoding="utf8")
print(data["segments"], data["validation"],data["wape"],data["baseline"],len(pairs))

