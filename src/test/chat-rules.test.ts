import { describe, expect, it } from "vitest";
import { chatToOpenFirst, isValidJoinKey } from "@/lib/chat-rules";

describe("join key", () => {
  it("accepts exactly 6 digits", () => {
    expect(isValidJoinKey("123456")).toBe(true);
    expect(isValidJoinKey("000000")).toBe(true);
  });
  it("rejects anything else", () => {
    expect(isValidJoinKey("12345")).toBe(false);
    expect(isValidJoinKey("1234567")).toBe(false);
    expect(isValidJoinKey("12a456")).toBe(false);
    expect(isValidJoinKey("")).toBe(false);
  });
});

describe("chat shown first on open", () => {
  it("opens the chat when the person is in exactly one", () => {
    expect(chatToOpenFirst([{ id: "a" }])).toEqual({ id: "a" });
  });
  it("shows the main menu with no chats or several", () => {
    expect(chatToOpenFirst([])).toBeNull();
    expect(chatToOpenFirst([{ id: "a" }, { id: "b" }])).toBeNull();
  });
});
