"""The run that /real-test plays before the visitor starts one: a real one, made by the same function that visitors use.
It asks that function for each act, as the page does, and keeps the answers as they came.

    python live/data/realtest.py https://uiagent-sigma.vercel.app/api/realtest     (or http://127.0.0.1:5328/api/realtest)
"""
import datetime, json, pathlib, sys, urllib.request

def ask(**body):
    request = urllib.request.Request(sys.argv[1], json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as answer:
        return json.load(answer)

files = lambda a: {k: a[k] for k in ("order", "log", "ledger")}
crash = ask(action="crash", moment="charged")
resume = ask(action="resume", **files(crash))
answer = ask(action="answer", answer="yes", **files(resume))
control = ask(action="control", order=crash["order"], moment="charged")
out = pathlib.Path(__file__).parents[2] / "public/real-test/recorded.json"
out.write_text(json.dumps({"day": datetime.date.today().isoformat(), "moment": "charged", "said": "yes", "crash": crash, "resume": resume, "answer": answer, "control": control}, indent=1) + "\n")
for name, a in ("crash", crash), ("resume", resume), ("answer", answer), ("control", control):
    print(name, [(p["pid"], p["signal"], p["exit_code"]) for p in a["processes"]], a["ledger"].count('"charge"'), "charge(s)")
