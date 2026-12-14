import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { logout as logoutApi } from '../../services/apiAuth';

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { mutate: logout, isPending } = useMutation({
    mutationFn: logoutApi,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(['user'], null);
      navigate('/login', { replace: true });
    },
    onError: (error) => {
      toast.error(error.message || 'Logout failed');
    },
  });

  return { logout, isPending };
}
