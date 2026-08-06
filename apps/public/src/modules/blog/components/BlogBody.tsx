import type { BlogBlock } from '../data/types';

export function BlogBody({ blocks }: { blocks: BlogBlock[] }) {
  return (
    <div className="flex flex-col gap-4 text-sm leading-relaxed text-gray-700">
      {blocks.map((block, i) => {
        const key = `${block.type}-${i}`;
        if (block.type === 'heading') {
          return (
            <h2 key={key} className="mt-2 text-lg font-bold text-gray-900">
              {block.text}
            </h2>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={key} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={key}>{block.text}</p>;
      })}
    </div>
  );
}
