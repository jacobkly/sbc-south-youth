"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

/* text: underlined words, for the parts of one screen, scrolling sideways when
   they don't fit. pill: filled pills, for filters on a list, wrapping onto more
   rows so every one stays in reach on a phone. */
const tabsListVariants = cva(
  "group/tabs-list flex items-center text-muted-foreground",
  {
    variants: {
      variant: {
        text: "-mx-5 max-w-[calc(100%+2.5rem)] scroll-px-5 [scrollbar-width:none] gap-6 overflow-x-auto px-5 sm:-mx-1 sm:max-w-[calc(100%+0.5rem)] sm:scroll-px-1 sm:px-1 [&::-webkit-scrollbar]:hidden",
        pill: "flex-wrap gap-2",
      },
    },
    defaultVariants: {
      variant: "text",
    },
  }
)

function TabsList({
  className,
  variant = "text",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md text-base font-medium whitespace-nowrap transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=text]/tabs-list:data-active:text-foreground group-data-[variant=text]/tabs-list:data-active:after:absolute group-data-[variant=text]/tabs-list:data-active:after:inset-x-0 group-data-[variant=text]/tabs-list:data-active:after:bottom-1.5 group-data-[variant=text]/tabs-list:data-active:after:h-0.5 group-data-[variant=text]/tabs-list:data-active:after:rounded-full group-data-[variant=text]/tabs-list:data-active:after:bg-foreground",
        "group-data-[variant=pill]/tabs-list:rounded-full group-data-[variant=pill]/tabs-list:bg-muted group-data-[variant=pill]/tabs-list:px-4 group-data-[variant=pill]/tabs-list:text-foreground group-data-[variant=pill]/tabs-list:data-active:bg-primary group-data-[variant=pill]/tabs-list:data-active:text-primary-foreground",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 text-base outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
