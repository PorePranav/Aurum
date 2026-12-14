import { useQuery } from '@tanstack/react-query';

import { fetchCategories as fetchCategoriesApi } from '../../services/apiCategories';

export function useCategories() {
  const {
    data: categories = [],
    isPending,
    error,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategoriesApi,
    staleTime: Infinity,
  });

  return {
    categories,
    isPending,
    error,
  };
}
