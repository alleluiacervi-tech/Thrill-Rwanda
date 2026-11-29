/** "Boeing 737-700 (winglets)/BBJ1" reads "Boeing 737-700". */
export const aircraftName = (name: string) => name.replace(/\s*\(.*?\)/g, "").replace(/\/.*$/, "").trim();
