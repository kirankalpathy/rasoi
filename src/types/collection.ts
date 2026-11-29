export interface Collection {
  id: string;
  name: string;
  description: string;
  recipeIds: string[];
  favourite: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CollectionInput = Pick<Collection, 'name' | 'description' | 'recipeIds' | 'favourite'>;
