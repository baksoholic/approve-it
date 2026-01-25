import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';

interface FormSettingsProps {
    name: string;
    description: string;
    setName: (name: string) => void;
    setDescription: (desc: string) => void;
}

export function FormSettings({ name, description, setName, setDescription }: FormSettingsProps) {
    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle>Form Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label>Form Name</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} />
                </div>
            </CardContent>
        </Card>
    );
}
