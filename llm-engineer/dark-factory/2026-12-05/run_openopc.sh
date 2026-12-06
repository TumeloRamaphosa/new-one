#!/bin/bash
# Runs on <MODEL_HOUSE_HOST>: gate eval + YouTube draft against the Model House Ollama container. Reads only, pulls nothing.
IP=$(sudo docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' darkdesk-stage-ollama-1 | awk '{print $1}')
export OLLAMA=http://$IP:11434
M=qwen3:4b-instruct-2507-q4_K_M
echo "=== GATE"; python3 /tmp/df-gate_eval.py $M
echo "=== YT"; python3 - <<'EOF'
import json,os,time,urllib.request
p=open('/tmp/df-yt-prompt.txt').read(); t=time.time()
r=json.load(urllib.request.urlopen(urllib.request.Request(os.environ['OLLAMA']+'/api/generate',data=json.dumps({"model":"qwen3:4b-instruct-2507-q4_K_M","prompt":p,"stream":False,"options":{"num_predict":700,"temperature":0.4}}).encode(),headers={"Content-Type":"application/json"}),timeout=900))
print(r["response"]); print(f"STATS eval_count={r.get('eval_count')} eval_rate={r.get('eval_count',0)/max(r.get('eval_duration',1)/1e9,1e-9):.2f} tok/s total={time.time()-t:.0f}s")
EOF
rm -f /tmp/df-gate_eval.py /tmp/df-yt-prompt.txt /tmp/df-run.sh
