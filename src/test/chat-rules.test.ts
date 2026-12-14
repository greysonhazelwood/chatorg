import { describe, expect, it } from "vitest";
import { chatToOpenFirst, isValidJoinKey, networkOf } from "@/lib/chat-rules";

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

describe("WiFi security network", () => {
  it("treats the same WiFi address as the same network", () => {
    expect(networkOf("203.0.113.7")).toBe(networkOf("203.0.113.7"));
    expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });
  it("treats a different address as a different network", () => {
    expect(networkOf("203.0.113.7")).not.toBe(networkOf("203.0.113.8"));
    expect(networkOf("2001:db8:1:2::5")).not.toBe(networkOf("2001:db8:1:3::5"));
  });
  it("treats two devices on one IPv6 WiFi as the same network", () => {
    expect(networkOf("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2");
    expect(networkOf("2001:0db8:0001:0002::5")).toBe("2001:db8:1:2");
  });
  it("gives no network when the address is missing or not an address", () => {
    expect(networkOf(null)).toBeNull();
    expect(networkOf("")).toBeNull();
    expect(networkOf("unknown")).toBeNull();
    expect(networkOf("999.1.1.1")).toBeNull();
  });
});
