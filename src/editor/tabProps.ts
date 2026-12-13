/* Props partagées par tous les onglets de l'éditeur. */

import { SiteConfig, UserData } from '../types';

export interface TabProps {
  config: SiteConfig;
  update: (patch: Partial<SiteConfig>) => void;
  user: UserData | null;
}
