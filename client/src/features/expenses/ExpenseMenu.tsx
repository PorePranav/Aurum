import { HiEye, HiPencil, HiTrash } from 'react-icons/hi2';

import Modal from '../../ui/Modal';
import Menus from '../../ui/Menus';
import ConfirmDelete from '../../ui/ConfirmDelete';

import UpdateExpenseForm from './UpdateExpenseForm';
import { useDeleteExpense } from './useDeleteExpense';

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
            {/* View Details */}
            <Menus.Button
              icon={<HiEye className="h-5 w-5" />}
              onClick={() => {
                console.log(expense);
              }}
            >
              View Details
            </Menus.Button>

            {/* Edit Expense */}
            <Modal.Open opens="edit-expense">
              <Menus.Button icon={<HiPencil className="h-5 w-5" />}>
                Edit Expense
              </Menus.Button>
            </Modal.Open>

            {/* Delete Expense */}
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

        {/* Edit Modal */}
        <Modal.Window name="edit-expense">
          <UpdateExpenseForm expense={expense} />
        </Modal.Window>

        {/* Delete Modal */}
        <Modal.Window name="delete-expense">
          <ConfirmDelete
            resourceName="expense"
            disabled={isDeleting}
            onDeleteHandler={() => deleteExpense(expense.id)}
          />
        </Modal.Window>
      </Modal>
    </Menus>
  );
}
