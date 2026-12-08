import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from 'lucide-react';

export interface RichTextEditorProps {
  /** Initial HTML. The editor is uncontrolled after mount; changes come back via onChange. */
  initialContent: string;
  onChange: (html: string) => void;
  label: string;
  placeholder?: string;
}

interface ToolbarButton {
  label: string;
  shortcut?: string;
  icon: LucideIcon;
  isActive?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

const GROUPS: ToolbarButton[][] = [
  [
    { label: 'Bold', shortcut: 'Ctrl+B', icon: Bold, isActive: (e) => e.isActive('bold'), run: (e) => e.chain().focus().toggleBold().run() },
    { label: 'Italic', shortcut: 'Ctrl+I', icon: Italic, isActive: (e) => e.isActive('italic'), run: (e) => e.chain().focus().toggleItalic().run() },
    { label: 'Underline', shortcut: 'Ctrl+U', icon: Underline, isActive: (e) => e.isActive('underline'), run: (e) => e.chain().focus().toggleUnderline().run() },
    { label: 'Strikethrough', icon: Strikethrough, isActive: (e) => e.isActive('strike'), run: (e) => e.chain().focus().toggleStrike().run() },
  ],
  [
    { label: 'Heading', icon: Heading2, isActive: (e) => e.isActive('heading', { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'Subheading', icon: Heading3, isActive: (e) => e.isActive('heading', { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  ],
  [
    { label: 'Bullet list', icon: List, isActive: (e) => e.isActive('bulletList'), run: (e) => e.chain().focus().toggleBulletList().run() },
    { label: 'Numbered list', icon: ListOrdered, isActive: (e) => e.isActive('orderedList'), run: (e) => e.chain().focus().toggleOrderedList().run() },
    { label: 'Quote', icon: Quote, isActive: (e) => e.isActive('blockquote'), run: (e) => e.chain().focus().toggleBlockquote().run() },
    { label: 'Code block', icon: Code2, isActive: (e) => e.isActive('codeBlock'), run: (e) => e.chain().focus().toggleCodeBlock().run() },
  ],
  [
    { label: 'Undo', shortcut: 'Ctrl+Z', icon: Undo2, run: (e) => e.chain().focus().undo().run() },
    { label: 'Redo', shortcut: 'Ctrl+Shift+Z', icon: Redo2, run: (e) => e.chain().focus().redo().run() },
  ],
];

const ALL_BUTTONS = GROUPS.flat();

export function RichTextEditor({
  initialContent,
  onChange,
  label,
  placeholder = 'Start writing…',
}: RichTextEditorProps): React.JSX.Element {
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true } })],
    content: initialContent,
    editorProps: {
      attributes: {
        class: 'editor-content',
        'aria-label': label,
        role: 'textbox',
        'aria-multiline': 'true',
        'data-placeholder': placeholder,
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  // Re-render the toolbar only when formatting state actually changes.
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      active: ALL_BUTTONS.map((button) => Boolean(current && button.isActive?.(current))),
      empty: current?.isEmpty ?? true,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
    }),
  });

  const isDisabled = (button: ToolbarButton): boolean => {
    if (!editor) return true;
    if (button.label === 'Undo') return !state?.canUndo;
    if (button.label === 'Redo') return !state?.canRedo;
    return false;
  };

  let index = 0;
  return (
    <div className={state?.empty ? 'editor is-empty' : 'editor'}>
      <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
        {GROUPS.map((group, groupIndex) => (
          <div className="toolbar-group" key={group[0].label}>
            {groupIndex > 0 && <span className="toolbar-divider" aria-hidden="true" />}
            {group.map((button) => {
              const active = Boolean(state?.active[index++]);
              const Icon = button.icon;
              const tooltip = button.shortcut ? `${button.label} (${button.shortcut})` : button.label;
              return (
                <button
                  key={button.label}
                  type="button"
                  title={tooltip}
                  aria-label={button.label}
                  aria-pressed={button.isActive ? active : undefined}
                  className={active ? 'toolbar-btn is-active' : 'toolbar-btn'}
                  onClick={() => editor && button.run(editor)}
                  disabled={isDisabled(button)}
                >
                  <Icon size={18} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
