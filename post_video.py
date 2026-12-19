"""Queue today's Go Now video on TikTok through Buffer at 19:30. Run after make_video.py. Posts once per day."""
import datetime as dt, json, sys
from pathlib import Path

ROOT = Path(__file__).parent
sys.path.insert(0, str(ROOT.parent / "tiktok-motivation-agent" / "pipeline"))
import buffer_client as buffer, storage

today = dt.date.today()
log = ROOT / "videos" / "posted.json"
posted = json.loads(log.read_text()) if log.exists() else {}
if str(today) in posted:
    raise SystemExit(f"ALREADY_QUEUED {posted[str(today)]}")
org = buffer.gql("query { account { organizations { id } } }")["data"]["account"]["organizations"][0]["id"]
channels = buffer.gql("query($o:OrganizationId!){channels(input:{organizationId:$o}){id name}}", {"o": org})["data"]["channels"]
channel = next((c["id"] for c in channels if c["name"].lower() == "gonow.flights"), None)
if not channel:
    raise SystemExit("NOT_CONNECTED: add @gonow.flights as a channel in Buffer")
video = ROOT / "videos" / f"gonow-{today}-v2.mp4"
url = storage.upload(video, f"gonow-{today}.mp4")
due = dt.datetime.combine(today, dt.time(19, 30)).astimezone()
due = max(due, dt.datetime.now().astimezone() + dt.timedelta(minutes=10))
caption = ("Which one would you book? Fares from London, seen recently, prices change. "
           "Find them at gonowflights.github.io #ad #cheapflights #traveluk #london #holiday")
out = buffer.gql("""mutation($i: CreatePostInput!){ createPost(input:$i){
    ... on PostActionSuccess { post { id dueAt } } ... on MutationError { message } } }""",
    {"i": {"text": caption, "channelId": channel, "schedulingType": "automatic", "mode": "customScheduled",
           "dueAt": due.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"), "assets": [{"video": {"url": url}}]}})
res = (out.get("data") or {}).get("createPost") or {}
if "post" not in res:
    raise SystemExit("FAILED " + json.dumps(out)[:400])
posted[str(today)] = res["post"]["dueAt"]
log.write_text(json.dumps(posted))
print("QUEUED", res["post"]["dueAt"])
