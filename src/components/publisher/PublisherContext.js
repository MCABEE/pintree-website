"use client";

import { createContext, useContext } from "react";

/**
 * `{ me, reloadMe, setActiveMember }`: the logged-in publication, from GET /news-media/me. `me.activeMember`
 * is the person using it; `setActiveMember(null)` asks again who that is.
 */
export const PublisherContext = createContext({ me: null, reloadMe: async () => {}, setActiveMember: () => {} });

export const usePublisher = () => useContext(PublisherContext);
