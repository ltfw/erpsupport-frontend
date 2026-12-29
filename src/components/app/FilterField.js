import React from 'react'

import { Field, FieldLabel } from '@/components/ui/field'
import { cn } from '@/lib/utils'

// A report filter: shadcn Field with its label above the control. Give the control the same
// id as htmlFor; pickers that open a dialog (CabangSelector...) have no id, so pass no htmlFor.
const FilterField = ({ label, htmlFor, className, children }) => (
  <Field className={cn('min-w-0 gap-2', className)}>
    <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
    {children}
  </Field>
)

export default FilterField
