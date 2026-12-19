import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const html = readFileSync(new URL("../web/studbot.html", import.meta.url), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];
for (const supported of [true, false]) {
  let spoken, stopped = 0;
  const elements = {};
  const get = key => elements[key] ??= {};
  const window = {addEventListener() {}, SpeechSynthesisUtterance: class {
    constructor(text) { this.text = text; }
  }};
  if (supported) window.speechSynthesis = {
    speak(line) { spoken = line.text; }, cancel() { stopped++; }
  };
  const document = {querySelector: get, querySelectorAll: () => []};
  runInNewContext(script, {window, document, SpeechSynthesisUtterance: window.SpeechSynthesisUtterance});
  assert.match(get("#reply").textContent, /Good morning/);
  assert.equal(get("#play").disabled, !supported);
  for (const [question, expected] of [
    ["payments", /40 dollars/], ["prepare meeting", /partner/],
    ["approve payments", /No action/], ["random", /I can give/]
  ]) {
    get("input").value = question;
    get("form").onsubmit({preventDefault() {}});
    assert.match(get("#reply").textContent, expected);
    if (supported) assert.equal(spoken, get("#reply").textContent);
  }
  get("#stop").onclick();
  assert.equal(stopped > 0, supported);
}
