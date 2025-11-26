// jest.setup.js
// register jest-dom matchers
require("@testing-library/jest-dom");

// polyfill TextEncoder/TextDecoder for libs that expect them (react-router, whatwg-streams, etc.)
const { TextEncoder, TextDecoder } = require("util");
if (typeof global.TextEncoder === "undefined") global.TextEncoder = TextEncoder;
if (typeof global.TextDecoder === "undefined") global.TextDecoder = TextDecoder;

// (optional) any other global shims you need for tests can go here
