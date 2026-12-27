import { describe, expect, it } from "vitest";
import { micProblemOf, pickMimeType, withSpoken } from "./voice-note.js";

describe("pickMimeType", () => {
  it("webm donde se puede; mp4 en un Safari anterior; si no, que elija el navegador", () => {
    expect(pickMimeType(() => true)).toBe("audio/webm;codecs=opus");
    expect(pickMimeType((type) => type === "audio/mp4")).toBe("audio/mp4");
    expect(pickMimeType(() => false)).toBeUndefined();
  });
});

describe("micProblemOf", () => {
  it("traduce los errores de getUserMedia", () => {
    const named = (name: string) => micProblemOf(new DOMException("x", name));
    expect(named("NotAllowedError")).toBe("denied");
    expect(named("NotFoundError")).toBe("no-mic");
    expect(named("NotReadableError")).toBe("in-use");
    expect(micProblemOf(new TypeError("x"))).toBe("unsupported");
    expect(micProblemOf(null)).toBe("unsupported");
  });
});

describe("withSpoken", () => {
  it("lo escrito va antes de lo dicho", () => {
    expect(withSpoken("Para el café: ", "hazme tres ideas")).toBe(
      "Para el café:\n\nhazme tres ideas",
    );
    expect(withSpoken("  \n", "hazme tres ideas")).toBe("hazme tres ideas");
  });
});
