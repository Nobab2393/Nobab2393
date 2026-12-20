#!/usr/bin/env python3
"""Run a model-free EmptyImage -> SaveImage graph against a local ComfyUI server."""
import json, time, urllib.request
from pathlib import Path

BASE='http://127.0.0.1:8188'  # Run on the server machine, not in a browser.
graph=json.loads((Path(__file__).parent/'smoke-test.json').read_text())
req=urllib.request.Request(BASE+'/prompt',data=json.dumps({'prompt':graph}).encode(),headers={'Content-Type':'application/json'})
with urllib.request.urlopen(req,timeout=10) as response:
    submitted=json.load(response)
prompt_id=submitted['prompt_id']
for _ in range(60):
    with urllib.request.urlopen(BASE+'/history/'+prompt_id,timeout=5) as response:
        result=json.load(response).get(prompt_id)
    if result:
        status=result.get('status',{})
        if status.get('status_str')!='success':
            raise SystemExit('Graph did not complete successfully: '+json.dumps(status))
        image=result['outputs']['2']['images'][0]
        print('PASS: prompt',prompt_id,'saved',image['filename'],'to',image['type'])
        break
    time.sleep(.5)
else:
    raise SystemExit('Timed out waiting for the graph')
