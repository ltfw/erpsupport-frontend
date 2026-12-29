// react-select styled with the shadcn theme tokens (src/index.css), so it follows light and dark mode
const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '2rem',
    backgroundColor: 'var(--background)',
    borderColor: state.isFocused ? 'var(--ring)' : 'var(--input)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: state.isFocused
      ? '0 0 0 3px color-mix(in srgb, var(--ring) 50%, transparent)'
      : 'none',
    '&:hover': { borderColor: state.isFocused ? 'var(--ring)' : 'var(--input)' },
  }),
  valueContainer: (base) => ({ ...base, padding: '0 0.625rem' }),
  dropdownIndicator: (base) => ({ ...base, padding: '0 0.5rem' }),
  clearIndicator: (base) => ({ ...base, padding: '0 0.25rem' }),
  menu: (base) => ({
    ...base,
    backgroundColor: 'var(--popover)',
    border: '1px solid var(--border)',
    boxShadow: '0 4px 12px rgb(0 0 0 / 0.08)',
    zIndex: 50,
  }),
  menuPortal: (base) => ({ ...base, zIndex: 60 }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? 'var(--primary)'
      : state.isFocused
        ? 'var(--accent)'
        : 'transparent',
    color: state.isSelected ? 'var(--primary-foreground)' : 'var(--popover-foreground)',
  }),
  singleValue: (base) => ({ ...base, color: 'var(--foreground)' }),
  multiValue: (base) => ({ ...base, backgroundColor: 'var(--secondary)' }),
  multiValueLabel: (base) => ({ ...base, color: 'var(--secondary-foreground)' }),
  input: (base) => ({ ...base, color: 'var(--foreground)' }),
  placeholder: (base) => ({ ...base, color: 'var(--muted-foreground)' }),
  indicatorSeparator: (base) => ({ ...base, backgroundColor: 'var(--border)' }),
  noOptionsMessage: (base) => ({ ...base, color: 'var(--muted-foreground)' }),
  loadingMessage: (base) => ({ ...base, color: 'var(--muted-foreground)' }),
}

export default selectStyles
