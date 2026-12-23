"""Optional Discord bot: disabled unless DISCORD_ENABLED and DISCORD_BOT_TOKEN are set."""
from __future__ import annotations

import logging
import threading
from typing import Callable

from . import agents_service
from .config import (
    DISCORD_BOT_TOKEN,
    DISCORD_CHANNEL_ID,
    DISCORD_DEFAULT_AGENT,
    DISCORD_ENABLED,
)

_log = logging.getLogger("studex.discord")
_bot_thread: threading.Thread | None = None
_post_fn: Callable[[str], None] | None = None


def is_configured() -> bool:
    return DISCORD_ENABLED and bool(DISCORD_BOT_TOKEN.strip())


def status() -> dict:
    return {
        "enabled": DISCORD_ENABLED,
        "configured": is_configured(),
        "running": _bot_thread is not None and _bot_thread.is_alive(),
        "channel_id_set": bool(DISCORD_CHANNEL_ID.strip()),
        "default_agent": DISCORD_DEFAULT_AGENT,
    }


def post_message(text: str) -> bool:
    if not is_configured() or not _post_fn:
        return False
    try:
        _post_fn(text[:1900])
        return True
    except Exception as e:
        _log.warning("discord post failed: %s", e)
        return False


def start_bot() -> None:
    global _bot_thread, _post_fn
    if not is_configured():
        _log.info("Discord integration off (set DISCORD_ENABLED=true and DISCORD_BOT_TOKEN to enable)")
        return
    if _bot_thread and _bot_thread.is_alive():
        return

    def run():
        global _post_fn
        try:
            import discord
        except ImportError:
            _log.error("discord.py not installed; pip install discord.py to use Discord")
            return

        intents = discord.Intents.default()
        intents.message_content = True
        client = discord.Client(intents=intents)
        channel_id = int(DISCORD_CHANNEL_ID) if DISCORD_CHANNEL_ID.strip().isdigit() else None

        @client.event
        async def on_ready():
            _log.info("Discord bot logged in as %s", client.user)
            ch = client.get_channel(channel_id) if channel_id else None
            if ch:
                try:
                    await ch.send("Studex home hub connected (agent chat available in this channel).")
                except Exception as e:
                    _log.warning("welcome message failed: %s", e)

        @client.event
        async def on_message(message):
            if message.author.bot:
                return
            if channel_id and message.channel.id != channel_id:
                return
            agent_id = DISCORD_DEFAULT_AGENT
            body = message.content.strip()
            if body.lower().startswith("!agent "):
                parts = body.split(maxsplit=2)
                if len(parts) >= 3 and parts[1] in agents_service.agent_ids():
                    agent_id = parts[1]
                    body = parts[2]
                elif len(parts) >= 2:
                    body = parts[1]
            if not body:
                return
            result, code = agents_service.chat(agent_id, body, speaker=str(message.author.id))
            if code != 200:
                await message.channel.send(result.get("error", "error"))
                return
            prefix = f"**{result['agent_name']}** ({result['mode']}): "
            await message.channel.send(prefix + result["reply"][:1800])

        async def _post(text: str):
            ch = client.get_channel(channel_id) if channel_id else None
            if ch:
                await ch.send(text)

        def sync_post(text: str):
            import asyncio

            if client.loop and client.is_ready():
                asyncio.run_coroutine_threadsafe(_post(text), client.loop).result(timeout=15)

        _post_fn = sync_post

        try:
            client.run(DISCORD_BOT_TOKEN)
        except Exception as e:
            _log.error("Discord bot stopped: %s", e)

    _bot_thread = threading.Thread(target=run, name="studex-discord", daemon=True)
    _bot_thread.start()