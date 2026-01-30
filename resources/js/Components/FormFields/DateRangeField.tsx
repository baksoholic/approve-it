import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import { CalendarRange } from 'lucide-react';

export default function DateRangeField({ field, value, onChange, mode }: BaseFieldProps) {
    const isPreview = mode === 'preview';
    const isRead = mode === 'read';
    const showTime = field.showTime ?? false;
    const dateFormat = field.dateFormat || 'MM/DD/YYYY';
    const parts = dateFormat.split(/[/.-]/);
    const separator = dateFormat.includes('/') ? '/' : dateFormat.includes('-') ? '-' : '.';

    if (isRead) {
        const rawValue = (value as string) || '';
        if (!rawValue) return <p className="text-xl text-gray-400 italic">No date range selected</p>;

        const [start, end] = rawValue.split('|');
        const formatDate = (val: string) => {
            if (!val) return '-';
            const [datePart, timePart] = val.split(/[ T]/);
            const [y, m, d] = datePart.split('-');
            const [hh, mm] = timePart ? timePart.split(':') : [];

            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const dateStr = `${d} ${months[parseInt(m) - 1]} ${y}`;
            const timeStr = (showTime && timePart) ? `, ${hh}:${mm}` : '';
            return `${dateStr}${timeStr}`;
        };

        return (
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3 text-3xl font-medium text-gray-900 border-b-2 border-transparent h-12">
                    <span className="text-sm font-semibold text-primary uppercase tracking-wider w-12">From</span>
                    <CalendarRange className="h-6 w-6 text-gray-400" />
                    <span>{formatDate(start)}</span>
                </div>
                <div className="flex items-center gap-3 text-3xl font-medium text-gray-900 border-b-2 border-transparent h-12">
                    <span className="text-sm font-semibold text-primary uppercase tracking-wider w-12">To</span>
                    <CalendarRange className="h-6 w-6 text-gray-400" />
                    <span>{formatDate(end)}</span>
                </div>
            </div>
        );
    }

    const rawValue = (value as string) || '';
    const [startPart = '', endPart = ''] = rawValue.split('|');

    const renderDateInput = (
        dateVal: string,
        labelPrefix: string,
        onUpdate: (newVal: string) => void
    ) => {
        const [dateSeg = '', timeSeg = ''] = dateVal.split(/[ T]/);
        const [y = '', m = '', d = ''] = dateSeg.split('-');
        const [hh = '', mm = ''] = timeSeg.split(':');

        const getDaysInMonth = (year: string, month: string) => {
            const yNum = parseInt(year) || new Date().getFullYear();
            const mNum = parseInt(month);
            if (!mNum) return 31;
            return new Date(yNum, mNum, 0).getDate();
        };

        const updateDate = (newY: string, newM: string, newD: string, newHH?: string, newMM?: string) => {
            const targetY = newY || y;
            const targetM = newM || m;
            const maxDays = getDaysInMonth(targetY, targetM);
            let targetD = newD || d;
            if (parseInt(targetD) > maxDays) targetD = maxDays.toString();

            const dateStr = `${targetY}-${targetM}-${targetD}`;
            if (showTime) {
                onUpdate(`${dateStr} ${newHH ?? hh}:${newMM ?? mm}`);
            } else {
                onUpdate(dateStr);
            }
        };

        return (
            <div className="flex flex-col gap-4">
                <span className={cn("text-xs font-bold uppercase tracking-widest", isPreview ? "text-gray-400" : "text-primary")}>{labelPrefix}</span>
                <div className={cn("flex flex-wrap items-end gap-x-4 gap-y-6", isPreview && "opacity-70")}>
                    {parts.map((p: string, idx: number) => {
                        let label = '';
                        let placeholder = '';
                        let curVal = '';
                        let maxLen = 2;
                        let onChangePart = (v: string) => { };

                        if (p === 'MM') {
                            label = 'Month'; placeholder = 'MM'; curVal = m;
                            onChangePart = (v) => {
                                const num = parseInt(v);
                                if (v === '' || (num >= 1 && num <= 12)) updateDate(y, v, d, hh, mm);
                                else if (num > 12) updateDate(y, '12', d, hh, mm);
                            };
                        } else if (p === 'DD') {
                            label = 'Day'; placeholder = 'DD'; curVal = d;
                            onChangePart = (v) => {
                                const num = parseInt(v);
                                const maxDays = getDaysInMonth(y, m);
                                if (v === '' || (num >= 1 && num <= maxDays)) updateDate(y, m, v, hh, mm);
                                else if (num > maxDays) updateDate(y, m, maxDays.toString(), hh, mm);
                            };
                        } else if (p === 'YYYY') {
                            label = 'Year'; placeholder = 'YYYY'; curVal = y; maxLen = 4;
                            onChangePart = (v) => updateDate(v, m, d, hh, mm);
                        }

                        return (
                            <div key={p} className="flex items-end gap-4">
                                <div className="flex flex-col gap-2">
                                    <Label className={cn("text-[10px] font-bold uppercase", isPreview ? "text-blue-600" : "text-primary")}>{label}</Label>
                                    {isPreview ? (
                                        <div className="border-b-2 border-blue-600 text-3xl text-blue-200 h-10 flex items-end pb-1" style={{ width: p === 'YYYY' ? '80px' : '50px' }}>
                                            {placeholder}
                                        </div>
                                    ) : (
                                        <Input
                                            type="text"
                                            inputMode="numeric"
                                            placeholder={placeholder}
                                            value={curVal}
                                            maxLength={maxLen}
                                            onChange={(e) => onChangePart(e.target.value.replace(/\D/g, ''))}
                                            className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 placeholder:text-primary/40"
                                            style={{ width: p === 'YYYY' ? '80px' : '50px' }}
                                        />
                                    )}
                                </div>
                                {idx < parts.length - 1 && (
                                    <span className={cn("text-3xl pb-1 font-light", isPreview ? "text-blue-600" : "text-primary")}>{separator}</span>
                                )}
                            </div>
                        );
                    })}

                    {showTime && (
                        <div className="flex items-end gap-x-4">
                            <span className={cn("text-3xl pb-1 font-light mx-2", isPreview ? "text-blue-600" : "text-primary")}> </span>
                            <div className="flex flex-col gap-2">
                                <Label className={cn("text-[10px] font-bold uppercase", isPreview ? "text-blue-600" : "text-primary")}>Hour</Label>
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
                                            const v = e.target.value.replace(/\D/g, '');
                                            const num = parseInt(v);
                                            if (v === '' || (num >= 0 && num <= 23)) updateDate(y, m, d, v, mm);
                                            else if (num > 23) updateDate(y, m, d, '23', mm);
                                        }}
                                        className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 placeholder:text-primary/40"
                                        style={{ width: '50px' }}
                                    />
                                )}
                            </div>
                            <span className={cn("text-3xl pb-1 font-light", isPreview ? "text-blue-600" : "text-primary")}>:</span>
                            <div className="flex flex-col gap-2">
                                <Label className={cn("text-[10px] font-bold uppercase", isPreview ? "text-blue-600" : "text-primary")}>Minute</Label>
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
                                        className="border-0 border-b-2 border-primary rounded-none bg-transparent text-3xl text-primary p-0 h-10 shadow-none focus-visible:ring-0 placeholder:text-primary/40"
                                        style={{ width: '50px' }}
                                    />
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-12">
            {renderDateInput(startPart, isPreview ? 'From date' : 'From', (v) => onChange?.(`${v}|${endPart}`))}
            <div className="h-px w-full bg-gray-100 relative">
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-xs font-bold text-gray-300 uppercase tracking-widest">To</span>
            </div>
            {renderDateInput(endPart, isPreview ? 'To date' : 'To', (v) => onChange?.(`${startPart}|${v}`))}
        </div>
    );
}
