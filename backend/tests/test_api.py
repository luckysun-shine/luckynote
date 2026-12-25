import os

os.environ.setdefault("LUCKYNOTE_DATA_DIR", "/tmp/luckynote-test")

from fastapi.testclient import TestClient

from backend.app.database import Base, engine
from backend.app.main import app


def setup_module():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def test_login_and_family_dashboard():
    with TestClient(app) as client:
        bad = client.post("/api/v1/auth/login", json={"username": "lin", "password": "nope"})
        assert bad.status_code == 400
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        assert res.status_code == 200
        token = res.json()["token"]
        dash = client.get("/api/v1/dashboard", headers={"Authorization": f"Bearer {token}"})
        assert dash.status_code == 200
        body = dash.json()
        assert body["family"]["income"] > 0
        assert "profit" in body["business"]
        # 经营收支单独统计，不得混入家庭总览数字
        assert body["business"]["income"] > 0
        assert body["business"]["expense"] >= 0
        assert abs(body["family"]["balance"] - (body["family"]["income"] - body["family"]["expense"])) < 0.01
        assert "opening_balance" in body["family"]
        assert "opening_balance" in body["business"]
        assert "recent_business" in body
        for tx in body["recent"]:
            assert tx["ledger_type"] != "business"
        for tx in body["recent_business"]:
            assert tx["ledger_type"] == "business"
        ingest = client.post(
            "/api/v1/ai/ingest",
            headers={"Authorization": f"Bearer {token}"},
            json={"text": "午餐花了 35，记我账上"},
        )
        assert ingest.status_code == 200
        assert ingest.json()["ok"] is True
        assert ingest.json()["items"][0]["amount"] == 35

        me_patch = client.patch(
            "/api/v1/me",
            headers={"Authorization": f"Bearer {token}"},
            json={"display_name": "小林测试"},
        )
        assert me_patch.status_code == 200
        assert me_patch.json()["display_name"] == "小林测试"

        pwd = client.post(
            "/api/v1/me/password",
            headers={"Authorization": f"Bearer {token}"},
            json={"old_password": "luckynote", "new_password": "luckynote2"},
        )
        assert pwd.status_code == 200

        acc = client.post(
            "/api/v1/accounts",
            headers={"Authorization": f"Bearer {token}"},
            json={"name": "测试钱包", "kind": "cash", "opening_balance": 100},
        )
        assert acc.status_code == 200
        acc_id = acc.json()["id"]

        client.delete(f"/api/v1/accounts/{acc_id}", headers={"Authorization": f"Bearer {token}"})

        bk = client.post("/api/v1/backups", headers={"Authorization": f"Bearer {token}"})
        assert bk.status_code == 200
        assert bk.json()["filename"].endswith(".zip")

        cfg = client.put(
            "/api/v1/backup-config",
            headers={"Authorization": f"Bearer {token}"},
            json={"enabled": True, "frequency": "daily", "hour": 4, "minute": 0, "keep_count": 5},
        )
        assert cfg.status_code == 200

        lst = client.get("/api/v1/backups", headers={"Authorization": f"Bearer {token}"})
        assert lst.status_code == 200
        assert len(lst.json()["items"]) >= 1


def test_ledgers_and_avatar_upload():
    from io import BytesIO

    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        token = res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        ledgers = client.get("/api/v1/ledgers", headers=headers)
        assert ledgers.status_code == 200
        before = len(ledgers.json())

        created = client.post(
            "/api/v1/ledgers",
            headers=headers,
            json={
                "name": "测试账本",
                "type": "personal",
                "icon": "🎁",
                "description": "单元测试",
                "include_in_family": False,
            },
        )
        assert created.status_code == 200
        lid = created.json()["id"]
        assert created.json()["description"] == "单元测试"

        patched = client.patch(
            f"/api/v1/ledgers/{lid}",
            headers=headers,
            json={"name": "测试账本改", "description": "已改"},
        )
        assert patched.status_code == 200
        assert patched.json()["name"] == "测试账本改"

        png = BytesIO(
            b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
            b"\x00\x00\x00\x0cIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xdb\x00\x00\x00\x00IEND\xaeB`\x82"
        )
        cover = client.post(
            f"/api/v1/ledgers/{lid}/cover",
            headers=headers,
            files={"file": ("cover.png", png, "image/png")},
        )
        assert cover.status_code == 200
        assert cover.json()["cover_url"]

        avatar = client.post(
            "/api/v1/me/avatar",
            headers=headers,
            files={"file": ("avatar.png", png, "image/png")},
        )
        assert avatar.status_code == 200
        assert avatar.json()["avatar_url"]

        media = client.get(avatar.json()["avatar_url"])
        assert media.status_code == 200

        deleted = client.delete(f"/api/v1/ledgers/{lid}", headers=headers)
        assert deleted.status_code == 200

        # 清空流水后应能删除带关联资金账户的经营账本
        biz = next(l for l in client.get("/api/v1/ledgers", headers=headers).json() if l["type"] == "business")
        biz_id = biz["id"]
        biz_txs = client.get(f"/api/v1/transactions?ledger_id={biz_id}", headers=headers).json()
        for t in biz_txs:
            client.delete(f"/api/v1/transactions/{t['id']}", headers=headers)
        del_biz = client.delete(f"/api/v1/ledgers/{biz_id}", headers=headers)
        assert del_biz.status_code == 200, del_biz.text

        after = client.get("/api/v1/ledgers", headers=headers)
        assert len(after.json()) == before - 1  # 额外删除了种子经营账本


def test_transaction_patch_and_delete():
    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        token = res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        txs = client.get("/api/v1/transactions?limit=50", headers=headers)
        assert txs.status_code == 200
        me = client.get("/api/v1/me", headers=headers).json()["user"]
        tx = next(t for t in txs.json() if t["user_id"] == me["id"])
        tx_id = tx["id"]

        patched = client.patch(
            f"/api/v1/transactions/{tx_id}",
            headers=headers,
            json={"amount": tx["amount"] + 1, "note": "测试改备注"},
        )
        assert patched.status_code == 200
        assert patched.json()["note"] == "测试改备注"

        username_patch = client.patch(
            "/api/v1/me",
            headers=headers,
            json={"username": "lin_edited"},
        )
        assert username_patch.status_code == 200
        assert username_patch.json()["username"] == "lin_edited"
        client.patch("/api/v1/me", headers=headers, json={"username": "lin"})

        created = client.post(
            "/api/v1/transactions",
            headers=headers,
            json={
                "ledger_id": tx["ledger_id"],
                "account_id": tx["account_id"],
                "category_id": tx["category_id"],
                "type": "expense",
                "amount": 1.23,
                "note": "待删除",
            },
        )
        assert created.status_code == 200
        del_id = created.json()["id"]

        deleted = client.delete(f"/api/v1/transactions/{del_id}", headers=headers)
        assert deleted.status_code == 200

        yuan = client.post("/api/v1/auth/login", json={"username": "yuan", "password": "luckynote"})
        yuan_headers = {"Authorization": f"Bearer {yuan.json()["token"]}"}
        forbidden = client.patch(
            f"/api/v1/transactions/{tx_id}",
            headers=yuan_headers,
            json={"note": "越权"},
        )
        assert forbidden.status_code == 403


def test_calendar_month_and_year():
    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        headers = {"Authorization": f"Bearer {res.json()['token']}"}
        now = __import__("datetime").datetime.now()
        month = client.get(
            f"/api/v1/calendar/month?year={now.year}&month={now.month}",
            headers=headers,
        )
        assert month.status_code == 200
        body = month.json()
        assert body["year"] == now.year
        assert body["month"] == now.month
        assert "summary" in body and "days" in body
        assert body["summary"]["expense"] >= 0

        year = client.get(f"/api/v1/calendar/year?year={now.year}", headers=headers)
        assert year.status_code == 200
        ybody = year.json()
        assert len(ybody["months"]) == 12
        assert ybody["summary"]["income"] >= 0
        # 全年每日数据要和各月合计对得上，整年日历靠它上色
        month_days = [d for d in ybody["days"] if d["date"].startswith(f"{now.year}-{now.month:02d}-")]
        assert month_days == body["days"]
        for m in ybody["months"]:
            in_month = [d for d in ybody["days"] if int(d["date"][5:7]) == m["month"]]
            assert abs(sum(d["expense"] for d in in_month) - m["expense"]) < 0.01
            assert abs(sum(d["income"] for d in in_month) - m["income"]) < 0.01

        day = client.get(
            f"/api/v1/transactions?year={now.year}&month={now.month}&day=1&limit=50",
            headers=headers,
        )
        assert day.status_code == 200
        assert isinstance(day.json(), list)

        me = client.get("/api/v1/me", headers=headers).json()["user"]
        by_person = client.get(
            f"/api/v1/calendar/month?year={now.year}&month={now.month}&owner_user_id={me['id']}",
            headers=headers,
        )
        assert by_person.status_code == 200
        pbody = by_person.json()
        assert pbody["person"]["id"] == me["id"]
        assert pbody["summary"]["expense"] >= 0

        yuan = client.post("/api/v1/auth/login", json={"username": "yuan", "password": "luckynote"})
        yuan_headers = {"Authorization": f"Bearer {yuan.json()['token']}"}
        peek = client.get(
            f"/api/v1/calendar/month?year={now.year}&month={now.month}&owner_user_id={me['id']}",
            headers=yuan_headers,
        )
        # 按记账人筛选对全家开放，结果仍只含自己看得见的账本
        assert peek.status_code == 200
        assert peek.json()["person"]["id"] == me["id"]


def test_dashboard_compares_same_days_of_previous_month():
    from datetime import datetime, timedelta

    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        headers = {"Authorization": f"Bearer {res.json()['token']}"}
        now = datetime.now()
        prev_start = (now.replace(day=1) - timedelta(days=1)).replace(day=1)

        def dash(y, m):
            return client.get(f"/api/v1/dashboard?year={y}&month={m}", headers=headers).json()

        before = dash(now.year, now.month)["previous"]
        assert before["until_day"] == now.day
        ledger = client.get("/api/v1/ledgers", headers=headers).json()[0]
        account = client.get("/api/v1/accounts", headers=headers).json()[0]
        cat = next(
            c
            for c in client.get("/api/v1/categories", headers=headers).json()
            if c["ledger_type"] == ledger["type"] and c["kind"] == "expense"
        )

        def add(day, amount):
            created = client.post(
                "/api/v1/transactions",
                headers=headers,
                json={
                    "type": "expense",
                    "amount": amount,
                    "ledger_id": ledger["id"],
                    "account_id": account["id"],
                    "category_id": cat["id"],
                    "occurred_at": f"{prev_start:%Y-%m}-{day:02d}T12:00:00",
                },
            )
            assert created.status_code == 200
            return created.json()["id"]

        ids = [add(1, 11)]
        expected = before["family"]["expense"] + 11
        prev_days = (now.replace(day=1) - timedelta(days=1)).day
        if now.day < prev_days:
            ids.append(add(prev_days, 500))  # 还没到的日子不能算进同期
        after = dash(now.year, now.month)["previous"]
        assert abs(after["family"]["expense"] - expected) < 0.01
        assert abs(sum(c["value"] for c in after["by_category"]) - expected) < 0.01

        # 看过去的月份时，和前一个整月比
        assert dash(prev_start.year, prev_start.month)["previous"]["until_day"] is None
        year = client.get(f"/api/v1/dashboard?year={now.year}&granularity=year", headers=headers).json()
        assert year["previous"] is None
        for tx_id in ids:
            client.delete(f"/api/v1/transactions/{tx_id}", headers=headers)


def test_ai_ingest_with_several_personal_ledgers():
    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        headers = {"Authorization": f"Bearer {res.json()['token']}"}
        first = next(x for x in client.get("/api/v1/ledgers", headers=headers).json() if x["type"] == "personal")
        extra = client.post("/api/v1/ledgers", headers=headers, json={"name": "第二本", "type": "personal"}).json()
        ingest = client.post("/api/v1/ai/ingest", headers=headers, json={"text": "午餐花了 35，记我账上"})
        assert ingest.status_code == 200
        tx = ingest.json()["transactions"][0]
        assert tx["ledger_id"] == first["id"]
        client.delete(f"/api/v1/transactions/{tx['id']}", headers=headers)
        client.delete(f"/api/v1/ledgers/{extra['id']}", headers=headers)


def test_insights_month_and_year():
    with TestClient(app) as client:
        res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote"})
        if res.status_code != 200:
            res = client.post("/api/v1/auth/login", json={"username": "lin", "password": "luckynote2"})
        assert res.status_code == 200
        headers = {"Authorization": f"Bearer {res.json()['token']}"}
        now = __import__("datetime").datetime.now()

        month = client.get(
            f"/api/v1/insights?year={now.year}&month={now.month}&granularity=month&scope=life&kind=expense",
            headers=headers,
        )
        assert month.status_code == 200
        body = month.json()
        assert body["period"]["granularity"] == "month"
        assert body["compare_period"]["label"]
        assert "totals" in body
        assert "focus" in body["totals"]
        assert "delta" in body["totals"]
        assert isinstance(body["categories"], list)
        assert isinstance(body["anomalies"], list)
        assert isinstance(body["savings_hints"], list)
        assert "summary_text" in body
        assert body["summary_text"]
        names = [c["name"] for c in body["categories"]]
        assert len(names) == len(set(names))

        year = client.get(
            f"/api/v1/insights?year={now.year}&granularity=year&scope=life&kind=expense",
            headers=headers,
        )
        assert year.status_code == 200
        ybody = year.json()
        assert ybody["period"]["granularity"] == "year"
        assert ybody["period"]["year"] == now.year

        biz = client.get(
            f"/api/v1/insights?year={now.year}&month={now.month}&scope=business&kind=expense",
            headers=headers,
        )
        assert biz.status_code == 200
        assert biz.json()["scope"] == "business"
