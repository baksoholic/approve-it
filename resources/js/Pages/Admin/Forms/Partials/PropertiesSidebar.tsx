import { FormFieldData } from '@/types/form-builder';
import { Label } from '@/Components/ui/label';
import { Switch } from '@/Components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Input } from '@/Components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/Components/ui/tabs";
import { ScrollArea } from '@/Components/ui/scroll-area';
import { AlignLeft, Hash, CheckSquare, Upload, Calendar, Link as LinkIcon, Mail, Phone, CalendarClock, CalendarRange } from 'lucide-react';

interface PropertiesSidebarProps {
    selectedField: FormFieldData | null;
    updateField: (id: string, key: keyof FormFieldData, value: any) => void;
}

const typeIcons = {
    text: <AlignLeft className="h-4 w-4" />,
    number: <Hash className="h-4 w-4" />,
    checkbox: <CheckSquare className="h-4 w-4" />,
    file: <Upload className="h-4 w-4" />,
    textarea: <AlignLeft className="h-4 w-4" />,
    url: <LinkIcon className="h-4 w-4" />,
    email: <Mail className="h-4 w-4" />,
    phone: <Phone className="h-4 w-4" />,
    datetime: <CalendarClock className="h-4 w-4" />,
    daterange: <CalendarRange className="h-4 w-4" />,
};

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


export function PropertiesSidebar({ selectedField, updateField }: PropertiesSidebarProps) {
    if (!selectedField) {
        return (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm p-8 text-center">
                Select a question to edit its properties
            </div>
        );
    }

    const optionsCount = selectedField.options?.length || 0;

    return (
        <Tabs defaultValue="question" className="flex-1 flex flex-col">
            <div className="px-4 pt-3 border-b">
                <TabsList className="w-full justify-start h-9 bg-transparent p-0 gap-4 border-b-0 -mb-px">
                    <TabsTrigger value="question" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Question</TabsTrigger>
                    <TabsTrigger value="design" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Design</TabsTrigger>
                    <TabsTrigger value="logic" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Logic</TabsTrigger>
                </TabsList>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-5 space-y-6">
                    <TabsContent value="question" className="mt-0 space-y-6 outline-none">
                        {/* Type Selector */}
                        <div className="space-y-3">
                            <Label>Type</Label>
                            <div className="grid grid-cols-1 gap-2">
                                <Select
                                    value={selectedField.type}
                                    onValueChange={(val: any) => updateField(selectedField.id, 'type', val)}
                                >
                                    <SelectTrigger className="w-full">
                                        <div className="flex items-center gap-2">
                                            {typeIcons[selectedField.type]}
                                            <span>{typeLabels[selectedField.type]}</span>
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.keys(typeIcons).map((key) => (
                                            <SelectItem key={key} value={key}>
                                                <div className="flex items-center gap-2">
                                                    {typeIcons[key as keyof typeof typeIcons]}
                                                    <span>{typeLabels[key as keyof typeof typeLabels]}</span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Settings */}
                        <div className="space-y-4">
                            <div className="font-medium text-sm border-b pb-2">Settings</div>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="req-toggle" className="font-normal text-gray-600">Required</Label>
                                <Switch
                                    id="req-toggle"
                                    checked={selectedField.required}
                                    onCheckedChange={(c) => updateField(selectedField.id, 'required', c)}
                                />
                            </div>

                            {/* Multiple Select specific settings */}
                            {selectedField.type === 'checkbox' && (
                                <>
                                    {/* Multiple Selection */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="multi-toggle" className="font-normal text-gray-600">Multiple selection</Label>
                                            <Switch
                                                id="multi-toggle"
                                                checked={selectedField.multipleSelection ?? false}
                                                onCheckedChange={(c) => updateField(selectedField.id, 'multipleSelection', c)}
                                            />
                                        </div>

                                        {selectedField.multipleSelection && (
                                            <div className="space-y-3 pl-0">
                                                <Select
                                                    value={selectedField.selectionType ?? 'unlimited'}
                                                    onValueChange={(val: 'unlimited' | 'exact' | 'range') => updateField(selectedField.id, 'selectionType', val)}
                                                >
                                                    <SelectTrigger className="w-full">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="unlimited">Unlimited</SelectItem>
                                                        <SelectItem value="exact">Exact number</SelectItem>
                                                        <SelectItem value="range">Range</SelectItem>
                                                    </SelectContent>
                                                </Select>

                                                {/* Exact number input */}
                                                {selectedField.selectionType === 'exact' && (
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={optionsCount}
                                                        value={selectedField.exactNumber ?? 1}
                                                        onChange={(e) => {
                                                            const val = Math.min(Math.max(1, parseInt(e.target.value) || 1), optionsCount);
                                                            updateField(selectedField.id, 'exactNumber', val);
                                                        }}
                                                        placeholder={`1 - ${optionsCount}`}
                                                    />
                                                )}

                                                {/* Range inputs */}
                                                {selectedField.selectionType === 'range' && (
                                                    <div className="flex gap-2">
                                                        <Input
                                                            type="number"
                                                            min={0}
                                                            max={(selectedField.rangeMax ?? optionsCount) - 1}
                                                            value={selectedField.rangeMin ?? 0}
                                                            onChange={(e) => {
                                                                const val = Math.min(Math.max(0, parseInt(e.target.value) || 0), (selectedField.rangeMax ?? optionsCount) - 1);
                                                                updateField(selectedField.id, 'rangeMin', val);
                                                            }}
                                                            placeholder="Min"
                                                        />
                                                        <Input
                                                            type="number"
                                                            min={(selectedField.rangeMin ?? 0) + 1}
                                                            max={optionsCount}
                                                            value={selectedField.rangeMax ?? optionsCount}
                                                            onChange={(e) => {
                                                                const val = Math.min(Math.max((selectedField.rangeMin ?? 0) + 1, parseInt(e.target.value) || 1), optionsCount);
                                                                updateField(selectedField.id, 'rangeMax', val);
                                                            }}
                                                            placeholder="Max"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Randomize */}
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="randomize-toggle" className="font-normal text-gray-600">Randomize</Label>
                                        <Switch
                                            id="randomize-toggle"
                                            checked={selectedField.randomize ?? false}
                                            onCheckedChange={(c) => updateField(selectedField.id, 'randomize', c)}
                                        />
                                    </div>

                                    {/* Other option */}
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="other-toggle" className="font-normal text-gray-600">"Other" option</Label>
                                        <Switch
                                            id="other-toggle"
                                            checked={selectedField.hasOtherOption ?? false}
                                            onCheckedChange={(c) => updateField(selectedField.id, 'hasOtherOption', c)}
                                        />
                                    </div>
                                </>
                            )}

                            {/* Text (Short & Long) validation settings */}
                            {(selectedField.type === 'text' || selectedField.type === 'textarea') && (
                                <div className="space-y-4 pt-2 border-t">
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Validation</div>
                                    <div className="space-y-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="min-len" className="text-xs text-gray-600">Min Characters</Label>
                                            <Input
                                                id="min-len"
                                                type="number"
                                                min={0}
                                                value={selectedField.minLength ?? ''}
                                                onChange={(e) => updateField(selectedField.id, 'minLength', e.target.value ? parseInt(e.target.value) : undefined)}
                                                placeholder="e.g. 5"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="max-len" className="text-xs text-gray-600">Max Characters</Label>
                                            <Input
                                                id="max-len"
                                                type="number"
                                                min={1}
                                                value={selectedField.maxLength ?? ''}
                                                onChange={(e) => updateField(selectedField.id, 'maxLength', e.target.value ? parseInt(e.target.value) : undefined)}
                                                placeholder="e.g. 255"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Number validation settings */}
                            {selectedField.type === 'number' && (
                                <div className="space-y-4 pt-2 border-t">
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Validation</div>
                                    <div className="space-y-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="min-num" className="text-xs text-gray-600">Min Value</Label>
                                            <Input
                                                id="min-num"
                                                type="number"
                                                value={selectedField.minNumber ?? ''}
                                                onChange={(e) => updateField(selectedField.id, 'minNumber', e.target.value ? parseFloat(e.target.value) : undefined)}
                                                placeholder="e.g. 0"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="max-num" className="text-xs text-gray-600">Max Value</Label>
                                            <Input
                                                id="max-num"
                                                type="number"
                                                value={selectedField.maxNumber ?? ''}
                                                onChange={(e) => updateField(selectedField.id, 'maxNumber', e.target.value ? parseFloat(e.target.value) : undefined)}
                                                placeholder="e.g. 100"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                            {/* Date, DateTime, & DateRange specific settings */}
                            {(selectedField.type === 'datetime' || selectedField.type === 'daterange') && (
                                <div className="space-y-4 pt-4 border-t">
                                    <div className="space-y-3">
                                        <div className="space-y-2">
                                            <Label className="text-xs text-gray-500 uppercase tracking-wider">Date format</Label>
                                            <Select
                                                value={selectedField.dateFormat || 'MM/DD/YYYY'}
                                                onValueChange={(val) => updateField(selectedField.id, 'dateFormat', val)}
                                            >
                                                <SelectTrigger className="w-full bg-white border-gray-200">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                                                    <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                                                    <SelectItem value="YYYY/MM/DD">YYYY/MM/DD</SelectItem>
                                                    <SelectItem value="MM-DD-YYYY">MM-DD-YYYY</SelectItem>
                                                    <SelectItem value="DD-MM-YYYY">DD-MM-YYYY</SelectItem>
                                                    <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                                                    <SelectItem value="MM.DD.YYYY">MM.DD.YYYY</SelectItem>
                                                    <SelectItem value="DD.MM.YYYY">DD.MM.YYYY</SelectItem>
                                                    <SelectItem value="YYYY.MM.DD">YYYY.MM.DD</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="time-toggle" className="font-normal text-gray-600">Time field</Label>
                                            <Switch
                                                id="time-toggle"
                                                checked={selectedField.showTime ?? (selectedField.type === 'datetime')}
                                                onCheckedChange={(c) => updateField(selectedField.id, 'showTime', c)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                            {/* Phone specific settings */}
                            {selectedField.type === 'phone' && (
                                <div className="space-y-4 pt-4 border-t">
                                    <div className="space-y-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="phone-code" className="text-xs text-gray-500 uppercase tracking-wider">Default Country Code</Label>
                                            <Input
                                                id="phone-code"
                                                value={selectedField.phoneCode || '+62'}
                                                onChange={(e) => updateField(selectedField.id, 'phoneCode', e.target.value)}
                                                placeholder="e.g. +62"
                                                className="bg-white border-gray-200"
                                            />
                                            <p className="text-[10px] text-gray-400">This will be shown as the initial country code.</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="design" className="mt-0 text-center text-gray-400 py-10">
                        <div className="text-sm">Layout options coming soon</div>
                    </TabsContent>
                    <TabsContent value="logic" className="mt-0 text-center text-gray-400 py-10">
                        <div className="text-sm">Logic rules coming soon</div>
                    </TabsContent>
                </div>
            </ScrollArea>
        </Tabs>
    );
}
