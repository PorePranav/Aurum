import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { HiEllipsisHorizontal } from 'react-icons/hi2';

import useOutsideClick from '../hooks/useOutsideClick';
import type { MenusContextType, Position } from '../types/types';

const MenusContext = createContext<MenusContextType | null>(null);

function useMenusContext() {
  const context = useContext(MenusContext);

  if (!context) {
    throw new Error('Menus components must be used inside Menus');
  }

  return context;
}

type MenuProps = {
  children: ReactNode;
};

function Menu({ children }: MenuProps) {
  return <div className="flex items-center justify-end">{children}</div>;
}

type ToggleProps = {
  id: string;
};

function Toggle({ id }: ToggleProps) {
  const { openId, close, open, setPosition } = useMenusContext();

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();

    const MENU_HEIGHT = 120;
    const fitsBelow = rect.bottom + 12 + MENU_HEIGHT <= window.innerHeight;

    setPosition({
      x: window.innerWidth - rect.right,
      y: fitsBelow ? rect.bottom + 12 : Math.max(8, rect.top - 12 - MENU_HEIGHT),
    });

    if (openId !== id) open(id);
    else close();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="More options"
      className="
        flex
        items-center
        justify-center
        rounded-2xl
        border
        border-transparent
        bg-transparent
        p-2
        text-muted
        transition-all
        hover:border-border
        hover:bg-elevated
        hover:text-primary
      "
    >
      <HiEllipsisHorizontal className="h-5 w-5" />
    </button>
  );
}

type ListProps = {
  id: string;
  children: ReactNode;
};

function List({ id, children }: ListProps) {
  const { openId, position, close } = useMenusContext();

  const ref = useOutsideClick<HTMLUListElement>(close);

  if (openId !== id) return null;

  return createPortal(
    <ul
      ref={ref}
      style={{
        right: `${position.x}px`,
        top: `${position.y}px`,
      }}
      className="
        fixed
        z-50
        min-w-55
        overflow-hidden
        rounded-3xl
        border
        border-border
        bg-surface
        p-2
        shadow-2xl
        backdrop-blur-xl
      "
    >
      {children}
    </ul>,
    document.body,
  );
}

type ButtonProps = {
  children: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'danger';
};

function Button({ children, icon, onClick, variant = 'default' }: ButtonProps) {
  const { close } = useMenusContext();

  function handleClick() {
    onClick?.();
    close();
  }

  const dangerStyles =
    variant === 'danger'
      ? `
        text-red-400
        hover:bg-red-500/10
        hover:text-red-300
      `
      : `
        text-primary
        hover:bg-elevated
      `;

  return (
    <li>
      <button
        type="button"
        onClick={handleClick}
        className={`
          flex
          w-full
          items-center
          gap-3
          rounded-2xl
          px-4
          py-3
          text-sm
          font-medium
          transition-all
          ${dangerStyles}
        `}
      >
        <span className="text-lg">{icon}</span>

        <span>{children}</span>
      </button>
    </li>
  );
}

type MenusProps = {
  children: ReactNode;
};

export default function Menus({ children }: MenusProps) {
  const [openId, setOpenId] = useState('');

  const [position, setPosition] = useState<Position>({
    x: 0,
    y: 0,
  });

  const close = () => setOpenId('');

  const open = (id: string) => setOpenId(id);

  useEffect(() => {
    function handleScroll() {
      close();
    }

    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, []);

  return (
    <MenusContext.Provider
      value={{
        openId,
        close,
        open,
        position,
        setPosition,
      }}
    >
      {children}
    </MenusContext.Provider>
  );
}

Menus.Menu = Menu;
Menus.Toggle = Toggle;
Menus.List = List;
Menus.Button = Button;
