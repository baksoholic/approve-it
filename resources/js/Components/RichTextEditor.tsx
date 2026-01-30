import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import { Button } from '@/Components/ui/button';
import { Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Link as LinkIcon, Undo, Redo } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function RichTextEditor({ value, onChange, placeholder, className }: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: {
                    class: 'text-primary underline',
                },
            }),
        ],
        content: value,
        onUpdate: ({ editor }: { editor: any }) => {
            onChange(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: 'min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            },
        },
    });

    // Update editor content if value changes externally
    useEffect(() => {
        if (editor && value !== editor.getHTML()) {
            // Only update if difference is significant to avoid cursor jump
            // For simple use cases, this check is often "if (editor.getHTML() !== value)"
            if (editor.getText() === '' && value === '') return;
            // editor.commands.setContent(value); 
            // Caution: setContent resets cursor. 
            // Since this is primarily for a modal where user types, external updates are rare 
            // except for reset.
            if (value === '' && editor.getHTML() !== '<p></p>') {
                editor.commands.clearContent();
            }
        }
    }, [value, editor]);

    if (!editor) {
        return null;
    }

    const ToolbarButton = ({ onClick, isActive, icon: Icon, title }: any) => (
        <Button
            type="button" // Important to prevent form submission
            variant="ghost"
            size="icon"
            className={cn(
                "h-8 w-8 hover:bg-gray-100 hover:text-gray-900",
                isActive ? "bg-gray-200 text-gray-900 hover:bg-gray-300" : "text-gray-500"
            )}
            onClick={onClick}
            title={title}
        >
            <Icon className="h-4 w-4" />
        </Button>
    );

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <div className="flex items-center gap-1 border rounded-md p-1 bg-white">
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    isActive={editor.isActive('bold')}
                    icon={Bold}
                    title="Bold"
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    isActive={editor.isActive('italic')}
                    icon={Italic}
                    title="Italic"
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    isActive={editor.isActive('underline')}
                    icon={UnderlineIcon}
                    title="Underline"
                />
                <div className="w-px h-4 bg-border mx-1" />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                    isActive={editor.isActive('bulletList')}
                    icon={List}
                    title="Bullet List"
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    isActive={editor.isActive('orderedList')}
                    icon={ListOrdered}
                    title="Ordered List"
                />
            </div>
            <EditorContent editor={editor} className="prose prose-sm max-w-none [&_.ProseMirror]:min-h-[100px] [&_.ProseMirror]:outline-none" />
        </div>
    );
}
