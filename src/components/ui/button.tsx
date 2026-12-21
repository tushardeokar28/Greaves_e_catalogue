import type {ComponentProps} from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva, type VariantProps} from 'class-variance-authority'

const variants=cva("inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-60 focus-visible:ring-2 ring-blue-400",{
 variants:{variant:{default:"rounded-lg bg-[#004294] hover:bg-[#003374] text-white w-full",link:"text-[#003e88] hover:underline"}},
 defaultVariants:{variant:"default"}
})
export function Button({asChild,variant,className,...props}:ComponentProps<'button'> & VariantProps<typeof variants> & {asChild?:boolean}){
 const Tag=asChild?Slot:'button'
 return <Tag className={variants({variant,className})} {...props}/>
}
