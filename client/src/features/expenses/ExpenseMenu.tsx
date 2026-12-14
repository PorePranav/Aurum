import { HiPencil, HiTrash } from 'react-icons/hi2';

import ExpenseForm from './ExpenseForm';
import { useDeleteExpense } from './useDeleteExpense';
import ConfirmDelete from '../../ui/ConfirmDelete';
import Menus from '../../ui/Menus';
import Modal from '../../ui/Modal';
import type { Expense } from '../../types/types';

type ExpenseMenuProps = {
  expense: Expense;
};

export default function ExpenseMenu({ expense }: ExpenseMenuProps) {
  const { deleteExpense, isDeleting } = useDeleteExpense();

  return (
    <Menus>
      <Modal>
        <Menus.Menu>
          <Menus.Toggle id={expense.id} />

          <Menus.List id={expense.id}>
            <Modal.Open opens="edit-expense">
              <Menus.Button icon={<HiPencil className="h-5 w-5" />}>
                Edit Expense
              </Menus.Button>
            </Modal.Open>

            <Modal.Open opens="delete-expense">
              <Menus.Button
                variant="danger"
                icon={<HiTrash className="h-5 w-5" />}
              >
                Delete Expense
              </Menus.Button>
            </Modal.Open>
          </Menus.List>
        </Menus.Menu>

        <Modal.Window name="edit-expense">
          <ExpenseForm expense={expense} />
        </Modal.Window>

        <Modal.Window name="delete-expense">
          <ConfirmDelete
            resourceName="expense"
            disabled={isDeleting}
            onDeleteHandler={(onDone) =>
              deleteExpense(expense.id, { onSuccess: onDone })
            }
          />
        </Modal.Window>
      </Modal>
    </Menus>
  );
}
