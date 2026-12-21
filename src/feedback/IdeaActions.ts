import { createContext, useContext } from 'react';
import { type Idea } from './ideas';

// What every idea card on the page can do, wherever it is shown.
export const IdeaActions = createContext({
  open: (_id: string) => {},
  vote: (_idea: Idea) => {},
});

export const useIdeaActions = () => useContext(IdeaActions);
