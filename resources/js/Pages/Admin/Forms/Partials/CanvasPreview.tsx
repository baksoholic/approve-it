import { FormFieldData } from '@/types/form-builder';
import { Badge } from "@/Components/ui/badge";
import { Label } from '@/Components/ui/label';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { AlignLeft, Hash, CheckSquare, Upload, Calendar, Link as LinkIcon, Mail, Phone, CalendarClock, CalendarRange } from 'lucide-react';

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
                    <div className="space-y-2">
                        <Input disabled placeholder="Type your answer here..." className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12" />
                        {(field.minLength || field.maxLength) && (
                            <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                                <div>
                                    {field.minLength && `Min: ${field.minLength}`}
                                </div>
                                <div>
                                    0 / {field.maxLength || '∞'}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {field.type === 'email' && (
                    <div className="flex items-center gap-4 w-full opacity-60">
                        <Input disabled placeholder="username" className="flex-1 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12 text-right" />
                        <span className="text-2xl text-gray-400 font-medium select-none">@</span>
                        <Input disabled placeholder="example.com" className="flex-1 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12" />
                    </div>
                )}

                {field.type === 'phone' && (
                    <div className="flex items-center gap-4 w-full opacity-60">
                        <Input
                            disabled
                            placeholder={field.phoneCode || '+62'}
                            className="w-24 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12 text-center"
                        />
                        <Input
                            disabled
                            type="tel"
                            maxLength={15}
                            placeholder="8xx-xxxx-xxxx"
                            className="flex-1 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12"
                        />
                    </div>
                )}

                {field.type === 'number' && (
                    <div className="space-y-2">
                        <Input disabled type="number" placeholder="Type your answer here..." className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 w-full h-12 transition-colors" />
                        {(field.minNumber !== undefined || field.maxNumber !== undefined) && (
                            <div className="text-xs text-gray-400 font-medium">
                                {field.minNumber !== undefined && field.maxNumber !== undefined
                                    ? `Range: ${field.minNumber} - ${field.maxNumber}`
                                    : field.minNumber !== undefined
                                        ? `Min: ${field.minNumber}`
                                        : `Max: ${field.maxNumber}`
                                }
                            </div>
                        )}
                    </div>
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
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center text-gray-400 bg-gray-50">
                        <Upload className="h-8 w-8 mb-2" />
                        <span>Max file size: 10MB</span>
                    </div>
                )}


                {field.type === 'url' && (
                    <div className="relative">
                        <LinkIcon className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
                        <Input disabled type="url" placeholder="https://example.com" className="border-0 border-b rounded-none pl-8 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12" />
                    </div>
                )}

                {field.type === 'datetime' && (() => {
                    const dateFormat = field.dateFormat || 'MM/DD/YYYY';
                    const showTime = field.showTime ?? (field.type === 'datetime');
                    const separator = dateFormat.includes('/') ? '/' : dateFormat.includes('-') ? '-' : '.';
                    const parts = dateFormat.split(/[/.-]/);

                    return (
                        <div className="flex flex-wrap items-end gap-x-4 gap-y-6">
                            {parts.map((part, index) => {
                                let label = '';
                                let placeholder = '';
                                if (part === 'MM') {
                                    label = 'Month';
                                    placeholder = 'MM';
                                } else if (part === 'DD') {
                                    label = 'Day';
                                    placeholder = 'DD';
                                } else if (part === 'YYYY') {
                                    label = 'Year';
                                    placeholder = 'YYYY';
                                }

                                return (
                                    <div key={part} className="flex items-end gap-4 opacity-70">
                                        <div className="flex flex-col gap-2">
                                            <Label className="text-blue-600 text-sm font-medium">{label}</Label>
                                            <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1" style={{ width: part === 'YYYY' ? '80px' : '50px' }}>
                                                {placeholder}
                                            </div>
                                        </div>
                                        {index < parts.length - 1 && (
                                            <span className="text-3xl text-blue-600 pb-1 font-light">{separator}</span>
                                        )}
                                    </div>
                                );
                            })}

                            {showTime && (
                                <div className="flex items-end gap-x-4 opacity-70">
                                    <span className="text-3xl text-blue-600 pb-1 font-light mx-2"> </span>
                                    <div className="flex flex-col gap-2">
                                        <Label className="text-blue-600 text-sm font-medium">Hour</Label>
                                        <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">
                                            HH
                                        </div>
                                    </div>
                                    <span className="text-3xl text-blue-600 pb-1 font-light">:</span>
                                    <div className="flex flex-col gap-2">
                                        <Label className="text-blue-600 text-sm font-medium">Minute</Label>
                                        <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">
                                            mm
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })()}

                {field.type === 'daterange' && (() => {
                    const showTime = field.showTime ?? false;
                    const dateFormat = field.dateFormat || 'MM/DD/YYYY';
                    const parts = dateFormat.split(/[/.-]/);
                    const separator = dateFormat.includes('/') ? '/' : dateFormat.includes('-') ? '-' : '.';

                    const renderSplitPreview = (labelPrefix: string) => (
                        <div className="flex flex-col gap-4">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{labelPrefix}</span>
                            <div className="flex flex-wrap items-end gap-x-4 gap-y-6 opacity-70">
                                {parts.map((part, index) => {
                                    let label = '';
                                    let placeholder = '';
                                    if (part === 'MM') {
                                        label = 'Month';
                                        placeholder = 'MM';
                                    } else if (part === 'DD') {
                                        label = 'Day';
                                        placeholder = 'DD';
                                    } else if (part === 'YYYY') {
                                        label = 'Year';
                                        placeholder = 'YYYY';
                                    }

                                    return (
                                        <div key={part} className="flex items-end gap-4">
                                            <div className="flex flex-col gap-2">
                                                <Label className="text-blue-600 text-[10px] font-bold uppercase">{label}</Label>
                                                <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1" style={{ width: part === 'YYYY' ? '80px' : '50px' }}>
                                                    {placeholder}
                                                </div>
                                            </div>
                                            {index < parts.length - 1 && (
                                                <span className="text-3xl text-blue-600 pb-1 font-light">{separator}</span>
                                            )}
                                        </div>
                                    );
                                })}

                                {showTime && (
                                    <div className="flex items-end gap-x-4">
                                        <span className="text-3xl text-blue-600 pb-1 font-light mx-2"> </span>
                                        <div className="flex flex-col gap-2">
                                            <Label className="text-blue-600 text-[10px] font-bold uppercase">Hour</Label>
                                            <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">
                                                HH
                                            </div>
                                        </div>
                                        <span className="text-3xl text-blue-600 pb-1 font-light">:</span>
                                        <div className="flex flex-col gap-2">
                                            <Label className="text-blue-600 text-[10px] font-bold uppercase">Minute</Label>
                                            <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">
                                                mm
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );

                    return (
                        <div className="space-y-12">
                            {renderSplitPreview('From date')}
                            <div className="h-px w-full bg-gray-100 relative">
                                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-xs font-bold text-gray-300 uppercase tracking-widest">To</span>
                            </div>
                            {renderSplitPreview('To date')}
                        </div>
                    );
                })()}

                {field.type === 'textarea' && (
                    <div className="space-y-2">
                        <Textarea disabled placeholder="Type your answer here..." className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-xl placeholder:text-blue-200 text-blue-600 min-h-[100px] resize-none" />
                        {(field.minLength || field.maxLength) && (
                            <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                                <div>
                                    {field.minLength && `Min: ${field.minLength}`}
                                </div>
                                <div>
                                    0 / {field.maxLength || '∞'}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div >
    );
}
