"""Runs a creative brief through the Claude Code CLI you already have (your plan, no API key).
API-key variables are removed from the environment so a run can never bill a paid API account."""
import os, shutil, subprocess
from agents.common import CFG, ROOT, log


class NeedsAgent(Exception):
    """No local model is available; whoever drives the pipeline has to carry out the brief."""


def run_brief(ep, agent, expects):
    brief = ROOT / "agents" / agent / "BRIEF.md"
    prompt = (f"You are the {agent} of an automated documentary studio. Working directory: {ROOT}. Episode: {ep}.\n"
              f"Read {brief} and carry it out completely. Files you must produce: {', '.join(expects)} in projects/{ep}/. "
              "projects/EPISODE_001/ is the finished reference for every format. Do not run main.py. Do not ask questions.")
    cmd = CFG["llm"]["command"]
    if not CFG["llm"]["enabled"] or not shutil.which(cmd[0]) or os.environ.get("CTNW_NO_LLM"):
        raise NeedsAgent(f"{agent}: carry out {brief} for {ep}; expected files: {', '.join(expects)}")
    env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN")}
    log(ep, agent, "running brief through Claude Code")
    r = subprocess.run([*cmd, "--allowedTools", "WebSearch,WebFetch,Read,Write,Edit,Glob,Grep", prompt], cwd=ROOT, env=env, timeout=3600, capture_output=True, text=True)
    missing = [f for f in expects if not (ROOT / "projects" / ep / f).exists()]
    if r.returncode or missing:
        raise NeedsAgent(f"{agent}: Claude Code run did not finish (exit {r.returncode}, missing {missing}). {r.stdout[-300:]} {r.stderr[-300:]}")
