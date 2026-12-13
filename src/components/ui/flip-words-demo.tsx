import React from "react";
import { FlipWords } from "./flip-words";

export function FlipWordsDemo() {
  const words = ["Images", "Files", "Code", "Docs"];

  return (
    <span className="inline-flex flex-wrap sm:flex-nowrap items-baseline justify-center sm:whitespace-nowrap">
      <span>Share&nbsp;</span>
      <FlipWords words={words} duration={2400} className="text-white font-medium" />
      <span>&nbsp;instantly</span>
    </span>
  );
}