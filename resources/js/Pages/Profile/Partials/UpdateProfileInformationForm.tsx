import { Link, useForm, usePage, router } from '@inertiajs/react';
import { FormEventHandler, useState, useRef } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Transition } from '@headlessui/react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { OtpDialog } from '@/Components/OtpDialog';
import { ImageCropDialog } from '@/Components/ImageCropDialog';
import { PageProps } from '@/types';

interface FormData {
    _method: string;
    name: string;
    email: string;
    avatar: File | null;
    otp_token: string;
}

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage<PageProps>().props.auth.user;
    const [showOtpDialog, setShowOtpDialog] = useState(false);
    const [showCropDialog, setShowCropDialog] = useState(false);
    const [tempImageSrc, setTempImageSrc] = useState<string>("");
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const photoInput = useRef<HTMLInputElement>(null);

    const { data, setData, post, errors, processing, recentlySuccessful, clearErrors } =
        useForm<FormData>({
            _method: 'PATCH',
            name: user.name,
            email: user.email,
            avatar: null,
            otp_token: '',
        });

    const emailChanged = data.email !== user.email;
    const isDirty = data.name !== user.name || emailChanged || data.avatar !== null;

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();

        // If email is changing, require OTP verification
        if (emailChanged) {
            setShowOtpDialog(true);
            return;
        }

        // If only name/avatar changed, submit directly
        // Use post with _method: PATCH to support file uploads in Inertia
        post(route('profile.update'), {
            preserveScroll: true,
            onSuccess: () => clearPhotoFileInput(),
        });
    };

    const handleOtpVerified = (token: string) => {
        // Use router.post with method spoofing for file upload support
        router.post(route('profile.update'), {
            _method: 'PATCH',
            name: data.name,
            email: data.email,
            avatar: data.avatar,
            otp_token: token,
        });
    };

    const selectNewPhoto = () => {
        photoInput.current?.click();
    };

    const updatePhotoPreview = () => {
        const photo = photoInput.current?.files?.[0];

        if (!photo) return;

        // Create object URL and open crop dialog
        const reader = new FileReader();

        reader.onload = (e) => {
            if (e.target?.result as string) {
                setTempImageSrc(e.target?.result as string);
                setShowCropDialog(true);
            }
        };

        reader.readAsDataURL(photo);
    };

    const handleCropComplete = (croppedBlob: Blob) => {
        // Convert blob to File object for Inertia
        const croppedFile = new File([croppedBlob], photoInput.current?.files?.[0]?.name || 'avatar.jpg', {
            type: 'image/jpeg',
        });

        // Set cropped file for upload
        setData('avatar', croppedFile);

        const previewUrl = URL.createObjectURL(croppedBlob);
        setPhotoPreview(previewUrl);
    };

    const clearPhotoFileInput = () => {
        if (photoInput.current) {
            photoInput.current.value = '';
        }
        setPhotoPreview(null);
        setData('avatar', null);
        clearErrors('avatar');
    };

    return (
        <section className={className}>
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Profile Photo */}
                <div className="col-span-6 sm:col-span-4">
                    {/* Profile Photo File Input */}
                    <input
                        type="file"
                        className="hidden"
                        ref={photoInput}
                        onChange={updatePhotoPreview}
                    />

                    <Label htmlFor="photo">Photo</Label>

                    <div className="mt-2 flex items-center gap-x-3">
                        {/* Current Profile Photo */}
                        {!photoPreview && (
                            <div className="h-20 w-20 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                                {user.avatar ? (
                                    <img
                                        src={`/storage/${user.avatar}`}
                                        alt={user.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="h-full w-full flex items-center justify-center text-xl font-medium text-gray-500">
                                        {user.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* New Profile Photo Preview */}
                        {photoPreview && (
                            <div
                                className="h-20 w-20 rounded-full bg-cover bg-no-repeat bg-center"
                                style={{
                                    backgroundImage: `url('${photoPreview}')`,
                                }}
                            />
                        )}

                        <Button
                            type="button"
                            variant="secondary"
                            className="mt-2 mr-2"
                            onClick={selectNewPhoto}
                        >
                            Select A New Photo
                        </Button>

                        {photoPreview && (
                            <Button
                                type="button"
                                variant="destructive" // ghost or destructive
                                className="mt-2"
                                onClick={clearPhotoFileInput}
                            >
                                Remove Photo
                            </Button>
                        )}
                    </div>

                    {errors.avatar && <p className="mt-2 text-sm text-red-600">{errors.avatar}</p>}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        className="max-w-md"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoFocus
                        autoComplete="name"
                    />
                    {errors.name && (
                        <p className="text-sm font-medium text-destructive">{errors.name}</p>
                    )}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        className="max-w-md"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />
                    {errors.email && (
                        <p className="text-sm font-medium text-destructive">{errors.email}</p>
                    )}
                    {errors.otp_token && (
                        <p className="text-sm font-medium text-destructive">{errors.otp_token}</p>
                    )}
                    {emailChanged && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                            <AlertCircle className="h-4 w-4" />
                            Changing your email requires verification via OTP.
                        </p>
                    )}
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="p-4 rounded-lg bg-warning/10 border border-warning/20">
                        <p className="text-sm text-warning-text">
                            Your email address is unverified.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="ml-2 font-medium underline hover:text-warning-text/80 transition-colors"
                            >
                                Click here to re-send the verification email.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-success-text">
                                A new verification link has been sent to your email address.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4 pt-2">
                    <Button type="submit" disabled={processing || !isDirty}>
                        Save Changes
                    </Button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-300"
                        enterFrom="opacity-0 translate-x-1"
                        leave="transition ease-in-out duration-300"
                        leaveTo="opacity-0 -translate-x-1"
                    >
                        <div className="flex items-center gap-1.5 text-sm text-success-text font-medium bg-success/10 px-3 py-1 rounded-full">
                            <CheckCircle2 className="h-4 w-4" />
                            Saved.
                        </div>
                    </Transition>
                </div>
            </form>

            {/* OTP Dialog for Email Change */}
            <OtpDialog
                open={showOtpDialog}
                onOpenChange={setShowOtpDialog}
                action="email_change"
                payload={{ new_email: data.email }}
                onVerified={handleOtpVerified}
                email={user.email}
            />

            {/* Image Crop Dialog */}
            <ImageCropDialog
                open={showCropDialog}
                onOpenChange={setShowCropDialog}
                imageSrc={tempImageSrc}
                onCropComplete={handleCropComplete}
                aspectRatio={1}
            />
        </section>
    );
}
