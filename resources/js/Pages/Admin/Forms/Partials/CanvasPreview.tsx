import { FormFieldData } from '@/types/form-builder';
import { Badge } from "@/Components/ui/badge";

import TextInputField from '@/Components/FormFields/TextInputField';
import EmailField from '@/Components/FormFields/EmailField';
import PhoneField from '@/Components/FormFields/PhoneField';
import NumberField from '@/Components/FormFields/NumberField';
import TextareaField from '@/Components/FormFields/TextareaField';
import UrlField from '@/Components/FormFields/UrlField';
import DateTimeField from '@/Components/FormFields/DateTimeField';
import DateRangeField from '@/Components/FormFields/DateRangeField';
import FileUploadField from '@/Components/FormFields/FileUploadField';

interface CanvasPreviewProps {
    field: FormFieldData;
    index: number;
    updateField: (id: string, key: keyof FormFieldData, value: any) => void;
}

const typeLabels = {
    text: 'Short Text',
    number: 'Number',
    checkbox: 'Multiple Select',
    file: 'File Upload',
    textarea: 'Long Text',
    url: 'URL',
    email: 'Email',
    phone: 'Phone Number',
    datetime: 'Date Time',
    daterange: 'Date Range',
};

export function CanvasPreview({
    field,
    index,
    updateField
}: CanvasPreviewProps) {
    return (
        <div className="w-full max-w-2xl mx-auto p-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-4 text-gray-400 text-sm font-medium flex items-center gap-3">
                <span className="flex items-center justify-center h-7 w-7 rounded bg-black text-white text-sm font-bold shadow-sm">
                    {index + 1}
                </span>
                <span className="uppercase tracking-wider text-sm font-semibold text-gray-500">{typeLabels[field.type]}</span>
                {field.required && <Badge variant="destructive" className="text-[10px] h-5 px-1.5">Required</Badge>}
            </div>

            <div className="group relative">
                <input
                    value={field.label}
                    onChange={(e) => updateField(field.id, 'label', e.target.value)}
                    className="w-full text-4xl font-normal border-none !border-transparent !shadow-none p-0 h-auto focus:outline-none !outline-none focus:ring-0 !ring-0 bg-transparent transition-all placeholder:text-gray-300"
                    placeholder="Type your question here..."
                />
                <div className="h-0.5 w-full bg-blue-600 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left mt-1" />
            </div>

            <textarea
                value={field.description || ''}
                onChange={(e) => updateField(field.id, 'description', e.target.value)}
                className="w-full mt-6 text-gray-500 border-none !border-transparent !shadow-none p-0 h-auto focus:outline-none !outline-none focus:ring-0 !ring-0 resize-none min-h-[40px] text-xl bg-transparent transition-all"
                placeholder="Add a description (optional)"
            />

            {field.type === 'checkbox' && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {field.multipleSelection ? (
                        <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100 font-medium">
                            {field.selectionType === 'unlimited' && 'Select many'}
                            {field.selectionType === 'exact' && `Select exactly ${field.exactNumber || 1}`}
                            {field.selectionType === 'range' && `Select between ${field.rangeMin || 0} and ${field.rangeMax || field.options.length}`}
                        </Badge>
                    ) : (
                        <Badge variant="outline" className="text-gray-400 font-medium italic border-gray-200">
                            Single selection
                        </Badge>
                    )}
                    {field.randomize && (
                        <Badge variant="outline" className="text-gray-400 border-gray-200">Randomized</Badge>
                    )}
                </div>
            )}

            <div className="mt-8">
                {/* --- Input Preview --- */}
                {field.type === 'text' && (
                    <TextInputField
                        field={field}
                        mode="preview"
                    />
                )}

                {field.type === 'email' && (
                    <EmailField field={field} mode="preview" />
                )}

                {field.type === 'phone' && (
                    <PhoneField field={field} mode="preview" />
                )}

                {field.type === 'number' && (
                    <NumberField field={field} mode="preview" />
                )}

                {field.type === 'checkbox' && (
                    <div className="space-y-3">
                        {field.options.map((opt, i) => (
                            <div key={i} className="group relative flex items-center gap-4 p-2 pl-3 pr-12 border border-blue-200 bg-blue-50/30 rounded-lg transition-all hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm">
                                <div className="flex items-center justify-center h-8 w-8 rounded bg-white border border-blue-200 text-sm font-bold text-blue-600 shadow-sm shrink-0">
                                    {String.fromCharCode(65 + i)}
                                </div>
                                <input
                                    value={opt}
                                    onChange={(e) => {
                                        const newOptions = [...field.options];
                                        newOptions[i] = e.target.value;
                                        updateField(field.id, 'options', newOptions);
                                    }}
                                    className="flex-1 bg-transparent border-none !border-transparent !shadow-none focus:outline-none !outline-none focus:ring-0 !ring-0 text-xl text-blue-900 font-medium h-10 px-0"
                                />
                                <button
                                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all text-white bg-blue-400 hover:bg-red-500 rounded-full p-1 shadow-md hover:scale-110"
                                    onClick={() => {
                                        const newOptions = field.options.filter((_, idx) => idx !== i);
                                        updateField(field.id, 'options', newOptions);
                                    }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            </div>
                        ))}

                        <button
                            className="text-blue-700 font-bold text-base hover:underline flex items-center gap-2 pl-1 mt-4 mb-4 transition-colors"
                            onClick={() => {
                                const newOptions = [...field.options, `Option ${field.options.length + 1}`];
                                updateField(field.id, 'options', newOptions);
                            }}
                        >
                            Add choice
                        </button>

                        {field.hasOtherOption && (
                            <div className="flex items-center gap-4 p-2 pl-3 border border-blue-100 bg-white/50 rounded-lg opacity-80 cursor-not-allowed">
                                <div className="flex items-center justify-center h-8 w-8 rounded bg-gray-50 border border-gray-100 text-sm font-bold text-gray-400 shadow-sm shrink-0">
                                    {String.fromCharCode(65 + field.options.length)}
                                </div>
                                <div className="flex-1 text-xl text-blue-300 font-medium h-10 flex items-center">
                                    Other...
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {field.type === 'file' && (
                    <FileUploadField field={field} mode="preview" />
                )}


                {field.type === 'url' && (
                    <UrlField field={field} mode="preview" />
                )}

                {field.type === 'datetime' && (
                    <DateTimeField field={field} mode="preview" />
                )}

                {field.type === 'daterange' && (
                    <DateRangeField field={field} mode="preview" />
                )}

                {field.type === 'textarea' && (
                    <TextareaField field={field} mode="preview" />
                )}
            </div>
        </div >
    );
}
