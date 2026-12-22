#!/usr/bin/env python3
"""One-shot local, read-only OCTOPODA device snapshot. No network or credentials."""
import argparse
import datetime
import json
import os
import pathlib
import re
import shutil
import subprocess
import time

def pct(n, d):
    return round(100 * n / d, 1) if d > 0 else None

def cpu_linux():
    def read():
        v = list(map(int, pathlib.Path("/proc/stat").read_text().splitlines()[0].split()[1:9]))
        return sum(v), v[3] + v[4]
    t1, idle1 = read()
    time.sleep(0.35)
    t2, idle2 = read()
    return pct((t2-t1)-(idle2-idle1), t2-t1)

def mem_linux():
    data = dict((k.rstrip(":"), int(v)) for k,v,*rest in (line.split() for line in pathlib.Path("/proc/meminfo").read_text().splitlines()) if v.isdigit())
    return pct(data["MemTotal"]-data["MemAvailable"], data["MemTotal"])

def battery():
    for p in pathlib.Path("/sys/class/power_supply").glob("BAT*/capacity"):
        try:
            return int(p.read_text().strip())
        except (ValueError,OSError):
            pass
    if shutil.which("pmset"):
        try:
            s = subprocess.run(["pmset","-g","batt"],capture_output=True,text=True,timeout=3,check=True).stdout
            match = re.search(r"(\d+)%",s)
            if match: return int(match.group(1))
        except (OSError,subprocess.SubprocessError):
            pass
    return None

def safe(fn):
    try: return fn()
    except (OSError,ValueError,KeyError,IndexError,AttributeError,ZeroDivisionError,subprocess.SubprocessError): return None

def sample():
    try:
        import psutil
        cpu=safe(lambda: psutil.cpu_percent(interval=.35))
        ram=safe(lambda: psutil.virtual_memory().percent)
        batt=safe(lambda: psutil.sensors_battery().percent)
    except ImportError:
        cpu=safe(cpu_linux)
        ram=safe(mem_linux)
        batt=None
    use=shutil.disk_usage(pathlib.Path.home())
    gpu=None
    if shutil.which("nvidia-smi"):
        def gpu_read():
            out=subprocess.run(["nvidia-smi","--query-gpu=utilization.gpu","--format=csv,noheader,nounits"],capture_output=True,text=True,check=True,timeout=4).stdout
            vals=[float(x.strip()) for x in out.splitlines() if x.strip()]
            return round(sum(vals)/len(vals),1) if vals else None
        gpu=safe(gpu_read)
    return dict(cpu=cpu,gpu=gpu,ram=ram,disk=pct(use.used,use.total),temp=None,battery=batt if batt is not None else safe(battery),agents=None)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--name",required=True,help="Exact device name from your Fleet Health inventory.")
    args=parser.parse_args()
    node={"name":args.name,"observedAt":datetime.datetime.now(datetime.timezone.utc).isoformat(),**sample()}
    print(json.dumps({"nodes":[node],"sessions":[]},indent=2,allow_nan=False))
if __name__=="__main__":main()
