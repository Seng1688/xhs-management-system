import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@workspace/ui/lib/utils"

const components: Components = {
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-left">{children}</table>
    </div>
  ),
}

export function AssistantMarkdown({ text }: { text: string }) {
  return (
    <div
      className={cn(
        "space-y-3",
        "[&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&_h1]:text-lg [&_h2]:text-base",
        "[&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        "[&_:is(ol,ul)]:space-y-1 [&_:is(ol,ul)]:pl-5 [&_ol]:list-decimal [&_ul]:list-disc",
        "[&_li.task-list-item]:list-none [&_li.task-list-item>input]:mr-2",
        "[&_code]:rounded [&_code]:bg-background/80 [&_code]:px-1 [&_code]:font-mono",
        "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:bg-background/80 [&_pre]:p-3",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_th]:min-w-24 [&_th]:bg-background/80 [&_th]:font-semibold",
        "[&_:is(th,td)]:px-3 [&_:is(th,td)]:py-2 [&_tbody_tr]:border-t [&_td]:align-top"
      )}
    >
      <Markdown
        components={components}
        remarkPlugins={[remarkGfm]}
        disallowedElements={["img"]}
        skipHtml
      >
        {text}
      </Markdown>
    </div>
  )
}
