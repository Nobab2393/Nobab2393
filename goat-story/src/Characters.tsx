import React from "react";
import { Person, PersonProps } from "./Person";

export const IFAT: Partial<PersonProps> = {
  skin: "#eab48a", hair: "styled", hairColor: "#17121f", outfit: "casual",
  top: "#1f1c33", accent: "#f2c230", pants: "#e9e2d2", shoes: "#f6f6fb", specs: "sun",
};
export const MOTIUR: Partial<PersonProps> = {
  skin: "#d3a078", hair: "grey", hairColor: "#bdbdca", outfit: "suit",
  top: "#2a3558", accent: "#a8242e", pants: "#222a42", shoes: "#17171f", specs: "round", stache: true,
};
export const OFFICER: Partial<PersonProps> = {
  skin: "#c98f68", hair: "short", hairColor: "#181418", outfit: "shirt",
  top: "#bdb69a", accent: "#7a2e2e", pants: "#35364a", shoes: "#1c1a1a", specs: null,
};

export function Ifat(p: PersonProps) {
  return <Person {...IFAT} {...p} />;
}
export function Motiur(p: PersonProps) {
  return <Person {...MOTIUR} {...p} />;
}
export function Officer(p: PersonProps) {
  return <Person {...OFFICER} {...p} />;
}
