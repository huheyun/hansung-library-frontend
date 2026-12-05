import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import './CustomDropdown.css';

interface CustomDropdownProps {
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
  placeholder?: string;
  isOptionDisabled?: (option: string) => boolean;
}

const CustomDropdown = ({
  options,
  selected,
  onSelect,
  placeholder,
  isOptionDisabled = () => false,
}: CustomDropdownProps) => {
  const [open, setOpen] = useState(false);
  // 키보드로 열었으면 첫 선택 가능 옵션으로 포커스를 옮긴다
  const focusFirstRef = useRef(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open || !focusFirstRef.current) return;
    focusFirstRef.current = false;
    menuRef.current?.querySelector<HTMLLIElement>('li[tabindex="0"]')?.focus();
  }, [open]);

  const close = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const handleClick = (option: string, disabled: boolean) => {
    if (disabled) return;
    onSelect(option);
    close(true);
  };

  const handleTriggerKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusFirstRef.current = true;
      if (open) {
        menuRef.current?.querySelector<HTMLLIElement>('li[tabindex="0"]')?.focus();
        focusFirstRef.current = false;
      } else {
        setOpen(true);
      }
    } else if (e.key === 'Escape') {
      close();
    }
  };

  // 포커스가 드롭다운 바깥으로 나가면 닫는다 (옵션으로 이동할 때는 유지)
  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  return (
    <div className="custom-dropdown" onBlur={handleBlur}>
      <div
        ref={triggerRef}
        className="selected"
        role="button"
        onClick={() => setOpen(!open)}
        onKeyDown={handleTriggerKeyDown}
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected || placeholder}
      </div>
      {open && (
        <ul
          ref={menuRef}
          className="dropdown-menu"
          role="listbox"
          onKeyDown={(e) => {
            if (e.key === 'Escape') close(true);
          }}
          aria-label={placeholder || '옵션 목록'}
        >
          {options.map((option, idx) => {
            const disabled = !!isOptionDisabled(option);
            return (
              <li
                key={idx}
                role="option"
                aria-disabled={disabled}
                aria-selected={option === selected}
                className={`${option === selected ? 'selected-item' : ''} ${disabled ? 'disabled' : ''}`}
                onClick={() => handleClick(option, disabled)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                    e.preventDefault();
                    handleClick(option, false);
                  }
                }}
                title={disabled ? '해당 옵션은 추천 대상이 아닙니다' : undefined}
                tabIndex={disabled ? -1 : 0}
              >
                {option}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default CustomDropdown;
