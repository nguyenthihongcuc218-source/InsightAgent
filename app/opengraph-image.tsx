import { ImageResponse } from "next/og";
export const alt = "InsightAgent — Product Intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() { return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 100, background: "#191b2a", color: "#f4f3ff" }}><div style={{ fontSize: 20, color: "#a897df", letterSpacing: 6 }}>PRODUCT INTELLIGENCE</div><div style={{ fontSize: 86, marginTop: 28 }}>InsightAgent</div><div style={{ fontSize: 28, marginTop: 24, color: "#a7a9bd" }}>From questions to insights.</div></div>, size); }
