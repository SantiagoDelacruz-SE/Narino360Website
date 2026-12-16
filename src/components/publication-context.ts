import { createContext } from "react";
export const PublicationContext = createContext<{
  sections: string[];
  admin: boolean;
}>({ sections: [], admin: false });
