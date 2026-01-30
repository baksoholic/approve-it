import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import { CalendarClock } from 'lucide-react';

export default function DateTimeField({ field, value, onChange, mode }: BaseFieldProps) {
    const isPreview = mode === 'preview';
    const isRead = mode === 'read';

    if (isRead) {
        // For Reviewer: Simple formatted string
        const rawValue = (value as string) || '';
        if (!rawValue) return <p className="text-xl text-gray-400 italic">No date selected</p>;

        const [datePart, timePart] = rawValue.split(/[ T]/);
        const [y, m, d] = datePart.split('-');
        const [hh, mm] = timePart ? timePart.split(':') : [];

        // Simple readable format: DD Month YYYY, HH:mm
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dateString = `${d} ${months[parseInt(m) - 1]} ${y}`;
        const timeString = timePart ? `, ${hh}:${mm}` : '';

        return (
            <div className="flex items-center gap-3 text-3xl font-medium text-gray-900 border-b-2 border-transparent h-12">
                <CalendarClock className="h-6 w-6 text-gray-400" />
                <span>{dateString}{timeString}</span>
            </div>
        );
    }

    const dateFormat = field.dateFormat || 'MM/DD/YYYY';
    const showTime = field.showTime ?? (field.type === 'datetime');
    const separator = dateFormat.includes('/') ? '/' : dateFormat.includes('-') ? '-' : '.';

    // Parse current value
    const rawValue = (value as string) || '';
    const [datePart, timePart] = rawValue.split(/[ T]/);
    const [y = '', m = '', d = ''] = datePart ? datePart.split('-') : [];
    const [hh = '', mm = ''] = timePart ? timePart.split(':') : [];

    const getDaysInMonth = (year: string, month: string) => {
        const yNum = parseInt(year) || new Date().getFullYear();
        const mNum = parseInt(month);
        if (!mNum) return 31;
        return new Date(yNum, mNum, 0).getDate();
    };

    const updateDate = (newY: string, newM: string, newD: string, newHH?: string, newMM?: string) => {
        // Clamp day
        const targetY = newY || y;
        const targetM = newM || m;
        const maxDays = getDaysInMonth(targetY, targetM);

        let targetD = newD || d;
        if (targetD && parseInt(targetD) > maxDays) {
            targetD = maxDays.toString();
        }

        const dateStr = `${targetY}-${targetM}-${targetD}`;
        if (showTime) {
            const timeStr = `${newHH ?? hh}:${newMM ?? mm}`;
            onChange?.(`${dateStr} ${timeStr}`);
        } else {
            onChange?.(dateStr);
        }
    };

    const parts = dateFormat.split(/[/.-]/);

    return (
        <div className={cn("flex flex-wrap items-end gap-x-4 gap-y-6", isPreview && "opacity-70")}>
            {parts.map((part: string, index: number) => {
                let label = '';
                let placeholder = '';
                let val = '';
                let width = 'w-16';
                let maxLength = 2;
                let onPartChange = (v: string) => { };

                if (part === 'MM') {
                    label = 'Month';
                    placeholder = 'MM';
                    val = m;
                    onPartChange = (v) => {
                        const num = parseInt(v);
                        if (v === '' || v === '0' || (num >= 1 && num <= 12)) {
                            updateDate(y, v, d, hh, mm);
                        } else if (num > 12) {
                            updateDate(y, '12', d, hh, mm);
                        }
                    };
                } else if (part === 'DD') {
                    label = 'Day';
                    placeholder = 'DD';
                    val = d;
                    onPartChange = (v) => {
                        const num = parseInt(v);
                        const maxDays = getDaysInMonth(y, m);
                        if (v === '' || v === '0' || (num >= 1 && num <= maxDays)) {
                            updateDate(y, m, v, hh, mm);
                        } else if (num > maxDays) {
                            updateDate(y, m, maxDays.toString(), hh, mm);
                        }
                    };
                } else if (part === 'YYYY') {
                    label = 'Year';
                    placeholder = 'YYYY';
                    val = y;
                    width = 'w-24';
                    maxLength = 4;
                    onPartChange = (v) => updateDate(v, m, d, hh, mm);
                }

                // In Preview mode, we don't bind values, we just show placeholder
                const displayValue = isPreview ? '' : val;

                return (
                    <div key={part} className="flex items-end gap-4">
                        <div className="flex flex-col gap-2">
                            <Label className={cn("text-sm font-medium", isPreview ? "text-blue-600" : "text-primary")}>{label}</Label>
                            {isPreview ? (
                                <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1" style={{ width: part === 'YYYY' ? '80px' : '50px' }}>
                                    {placeholder}
                                </div>
                            ) : (
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    placeholder={placeholder}
                                    value={displayValue}
                                    maxLength={maxLength}
                                    onChange={(e) => {
                                        const v = e.target.value.replace(/\D/g, '');
                                        onPartChange(v);
                                    }}
                                    className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 transition-all placeholder:text-primary/40"
                                    style={{ width: part === 'YYYY' ? '80px' : '50px' }}
                                />
                            )}
                        </div>
                        {index < parts.length - 1 && (
                            <span className={cn("text-3xl pb-1 font-light", isPreview ? "text-blue-600" : "text-primary")}>{separator}</span>
                        )}
                    </div>
                );
            })}

            {showTime && (
                <div className={cn("flex items-end gap-x-4", isPreview && "opacity-70")}>
                    <span className={cn("text-3xl pb-1 font-light mx-2", isPreview ? "text-blue-600" : "text-primary")}> </span>
                    <div className="flex flex-col gap-2">
                        <Label className={cn("text-sm font-medium", isPreview ? "text-blue-600" : "text-primary")}>Hour</Label>
                        {isPreview ? (
                            <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">HH</div>
                        ) : (
                            <Input
                                type="text"
                                inputMode="numeric"
                                placeholder="HH"
                                value={hh}
                                maxLength={2}
                                onChange={(e) => {
                                    const v = e.target.value.replace(/\D/g, ''); // Digits only
                                    const num = parseInt(v);
                                    if (v === '' || (num >= 0 && num <= 23)) updateDate(y, m, d, v, mm);
                                    else if (num > 23) updateDate(y, m, d, '23', mm);
                                }}
                                className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 transition-all placeholder:text-primary/40"
                                style={{ width: '50px' }}
                            />
                        )}
                    </div>
                    <span className={cn("text-3xl pb-1 font-light", isPreview ? "text-blue-600" : "text-primary")}>:</span>
                    <div className="flex flex-col gap-2">
                        <Label className={cn("text-sm font-medium", isPreview ? "text-blue-600" : "text-primary")}>Minute</Label>
                        {isPreview ? (
                            <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1 w-[50px]">mm</div>
                        ) : (
                            <Input
                                type="text"
                                inputMode="numeric"
                                placeholder="mm"
                                value={mm}
                                maxLength={2}
                                onChange={(e) => {
                                    const v = e.target.value.replace(/\D/g, '');
                                    const num = parseInt(v);
                                    if (v === '' || (num >= 0 && num <= 59)) updateDate(y, m, d, hh, v);
                                    else if (num > 59) updateDate(y, m, d, hh, '59');
                                }}
                                className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 transition-all placeholder:text-primary/40"
                                style={{ width: '50px' }}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
