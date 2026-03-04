export type AsvsLevel = 1 | 2 | 3;

export type AsvsRequirement = {
  /** Identifiant ASVS (ex: V1.1.1). */
  id: string;
  /** Niveaux ASVS auxquels l’exigence s’applique. */
  levels: AsvsLevel[];
  /** Section/chapitre (ex: V1 - Architecture, Design and Threat Modeling). */
  section: string;
  /** Libellé de l’exigence. */
  requirement: string;

  /** Champs optionnels si disponibles dans la source. */
  category?: string;
  cwe?: string;
  nist?: string;
};

export type AsvsChecklistFile =
  | AsvsRequirement[]
  | {
      version?: string;
      source?: string;
      generatedAt?: string;
      requirements: AsvsRequirement[];
    };
