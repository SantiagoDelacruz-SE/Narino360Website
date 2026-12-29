import type { Component } from "@/lib/domain";
import { createContext, useContext } from "react";
export const PublicationContext = createContext<{
  components: Component[];
  sections: string[];
  admin: boolean;
}>({ components: [], sections: [], admin: false });

export function useVisibleComponents() {
  return useContext(PublicationContext).components;
}
