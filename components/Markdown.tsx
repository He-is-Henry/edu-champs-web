import ReactMarkdown from "react-markdown";

/**
 * Renders blog Markdown. react-markdown never inserts raw HTML, so a post can't inject scripts.
 * Links open in a new tab.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-4 text-slate-800">
      <ReactMarkdown
        components={{
          h1: (p) => <h2 className="mt-8 text-2xl font-bold text-slate-900" {...p} />,
          h2: (p) => <h2 className="mt-8 text-2xl font-bold text-slate-900" {...p} />,
          h3: (p) => <h3 className="mt-6 text-xl font-semibold text-slate-900" {...p} />,
          p: (p) => <p className="leading-7" {...p} />,
          ul: (p) => <ul className="list-disc space-y-1 pl-6" {...p} />,
          ol: (p) => <ol className="list-decimal space-y-1 pl-6" {...p} />,
          blockquote: (p) => <blockquote className="border-l-4 border-teal-200 pl-4 italic text-slate-600" {...p} />,
          code: (p) => <code className="rounded bg-slate-100 px-1 py-0.5 text-sm" {...p} />,
          pre: (p) => <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-sm text-slate-100 [&_code]:bg-transparent [&_code]:p-0" {...p} />,
          a: ({ href, ...p }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline" {...p} />,
          img: ({ alt, src }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt={alt ?? ""} src={typeof src === "string" ? src : undefined} className="max-w-full rounded-lg" />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
