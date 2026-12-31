export function touchPad(act, unlock) {
  const pad = document.getElementById("pad"),
    held = new Map();
  const clear = () => {
    held.clear();
    for (const b of pad.querySelectorAll("button"))
      b.classList.remove("pressed");
  };
  for (const b of pad.querySelectorAll("button")) {
    b.onpointerdown = (e) => {
      e.preventDefault();
      unlock();
      b.setPointerCapture(e.pointerId);
      if (b.dataset.act) act(b.dataset.act);
      else {
        held.set(e.pointerId, b.dataset.key);
        b.classList.add("pressed");
      }
    };
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        (e) => {
          held.delete(e.pointerId);
          if (!Array.from(held.values()).includes(b.dataset.key))
            b.classList.remove("pressed");
        };
  }
  return {
    clear,
    has: (k) => Array.from(held.values()).includes(k),
    show: (on) => {
      if (pad.hidden === on) {
        pad.hidden = !on;
        if (!on) clear();
      }
    },
  };
}
