const hub = window.SolutionsHub;
const $ = (id) => document.getElementById(id);
let toLock = null;   // { name, bytes }
let toUnlock = null; // { name, bytes }
let busy = false;

function say(id, text, kind) {
  const el = $(id);
  el.textContent = text;
  el.className = "status" + (kind ? " " + kind : "");
}

function tab(which) {
  $("tab-lock").classList.toggle("on", which === "lock");
  $("tab-unlock").classList.toggle("on", which === "unlock");
  $("lock").classList.toggle("hidden", which !== "lock");
  $("unlock").classList.toggle("hidden", which !== "unlock");
}
$("tab-lock").onclick = () => tab("lock");
$("tab-unlock").onclick = () => tab("unlock");

function strength(pw) {
  if (!pw) return ["", ""];
  let kinds = 0;
  for (const re of [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/]) if (re.test(pw)) kinds++;
  if (pw.length < 8) return ["Too short", "weak"];
  if (pw.length >= 16 || (pw.length >= 12 && kinds >= 3)) return ["Strong", "good"];
  if (pw.length >= 10 && kinds >= 2) return ["OK. Longer is better.", "fair"];
  return ["Weak. Try a longer password, or a few random words.", "weak"];
}

function refreshLock() {
  const pw = $("lock-pw").value, pw2 = $("lock-pw2").value;
  const [text, cls] = strength(pw);
  const s = $("strength");
  s.textContent = text ? "Password strength: " + text : "";
  s.className = "small " + (cls || "hub-muted");
  $("lock-go").disabled = busy || !toLock || pw.length < 8 || pw !== pw2;
  if (pw2 && pw !== pw2) say("lock-status", "The two passwords don't match.", "bad");
  else if ($("lock-status").textContent === "The two passwords don't match.") say("lock-status", "");
}
function refreshUnlock() {
  $("unlock-go").disabled = busy || !toUnlock || !$("unlock-pw").value;
}
$("lock-pw").oninput = refreshLock;
$("lock-pw2").oninput = refreshLock;
$("unlock-pw").oninput = refreshUnlock;

function sizeText(n) {
  if (n < 1024) return n + " bytes";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / 1024 / 1024).toFixed(1) + " MB";
}

$("lock-pick").onclick = async () => {
  try {
    const f = await hub.files.open({ as: "bytes", title: "choose a file to lock" });
    if (!f) return;
    toLock = { name: f.name, bytes: f.bytes };
    $("lock-file").textContent = f.name + " (" + sizeText(f.size) + ")";
    say("lock-status", "");
    if (Lockbox.isLockbox(f.bytes)) say("lock-status", "This file is already locked. Use Unlock a file to open it.", "bad");
  } catch (e) { say("lock-status", e.message, "bad"); }
  refreshLock();
};

$("unlock-pick").onclick = async () => {
  try {
    const f = await hub.files.open({ as: "bytes", extensions: ["lockbox"], title: "choose a .lockbox file" });
    if (!f) return;
    if (!Lockbox.isLockbox(f.bytes)) { toUnlock = null; $("unlock-file").textContent = f.name; say("unlock-status", "This isn't a Lockbox file.", "bad"); refreshUnlock(); return; }
    toUnlock = { name: f.name, bytes: f.bytes };
    $("unlock-file").textContent = f.name + " (" + sizeText(f.size) + ")";
    say("unlock-status", "");
  } catch (e) { say("unlock-status", e.message, "bad"); }
  refreshUnlock();
};

$("lock-go").onclick = async () => {
  if (!toLock) return;
  busy = true; refreshLock();
  say("lock-status", "Locking...");
  try {
    const sealed = await Lockbox.lock(toLock.name, toLock.bytes, $("lock-pw").value);
    const saved = await hub.files.save({ name: toLock.name + ".lockbox", data: sealed });
    if (saved) {
      say("lock-status", "Locked and saved as " + toLock.name + ".lockbox. Your original file hasn't been changed, so delete it yourself if you no longer need it.", "ok");
      $("lock-pw").value = ""; $("lock-pw2").value = "";
    } else say("lock-status", "Not saved.");
  } catch (e) { say("lock-status", e.message, "bad"); }
  busy = false; refreshLock();
};

$("unlock-go").onclick = async () => {
  if (!toUnlock) return;
  busy = true; refreshUnlock();
  say("unlock-status", "Unlocking...");
  try {
    const f = await Lockbox.unlock(toUnlock.bytes, $("unlock-pw").value);
    const saved = await hub.files.save({ name: f.name, data: f.bytes });
    if (saved) { say("unlock-status", "Unlocked and saved as " + f.name + ".", "ok"); $("unlock-pw").value = ""; }
    else say("unlock-status", "Not saved.");
  } catch (e) { say("unlock-status", e.message, "bad"); }
  busy = false; refreshUnlock();
};

if (!(window.crypto && crypto.subtle)) {
  say("lock-status", "This version of Solutions Hub can't run Lockbox. Update the hub and try again.", "bad");
  $("lock-pick").disabled = true; $("unlock-pick").disabled = true;
}


$("lock-pw2").addEventListener("keydown", (e) => { if (e.key === "Enter" && !$("lock-go").disabled) $("lock-go").click(); });
$("unlock-pw").addEventListener("keydown", (e) => { if (e.key === "Enter" && !$("unlock-go").disabled) $("unlock-go").click(); });
