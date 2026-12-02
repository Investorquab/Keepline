import { describe, it, expect } from "vitest";
import { parseCommand, isAuthorizedChat } from "../src/core/telegram.js";

describe("telegram command parsing", () => {
  it("parses the core commands", () => {
    expect(parseCommand("/status")).toEqual({ cmd: "status" });
    expect(parseCommand("/list")).toEqual({ cmd: "list" });
    expect(parseCommand("/freeze")).toEqual({ cmd: "freeze" });
    expect(parseCommand("/topup mum")).toEqual({ cmd: "topup", id: "mum" });
    expect(parseCommand("/start")).toEqual({ cmd: "help" });
  });
  it("handles @botname suffixes and aliases", () => {
    expect(parseCommand("/topup@KeeplineBot shop")).toEqual({ cmd: "topup", id: "shop" });
    expect(parseCommand("/revoke")).toEqual({ cmd: "freeze" });
    expect(parseCommand("/pay kid")).toEqual({ cmd: "topup", id: "kid" });
  });
  it("rejects an injection-y beneficiary id", () => {
    expect(parseCommand("/topup mum; rm -rf /").cmd).toBe("unknown");
    expect(parseCommand("/topup ../../etc").cmd).toBe("unknown");
  });
});

describe("telegram authorization", () => {
  it("only the owner chat may command", () => {
    expect(isAuthorizedChat(12345, "12345")).toBe(true);
    expect(isAuthorizedChat(99999, "12345")).toBe(false);
    expect(isAuthorizedChat(12345, undefined)).toBe(false); // no owner set ⇒ nobody
  });
});
