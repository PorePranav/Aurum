import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { login as loginApi } from '../../services/apiAuth';
import type { LoginPayload, User } from '../../types/types';

export function useLogin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    mutate: login,
    isPending,
    error,
  } = useMutation<User, Error, LoginPayload>({
    mutationFn: loginApi,
    onSuccess: (user) => {
      queryClient.setQueryData(['user'], user);
      toast.success('Logged in successfully');
      navigate('/dashboard', { replace: true });
    },
    onError: (error) => {
      toast.error(error.message || 'Login failed');
    },
  });

  return {
    login,
    isPending,
    error,
  };
}
