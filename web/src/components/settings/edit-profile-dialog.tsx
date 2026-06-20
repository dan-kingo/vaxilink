"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useUpdateMe } from "@/hooks/use-profiles";
import { getErrorMessage } from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { AuthProfile } from "@/types/api";

const schema = z.object({
  full_name: z.string().trim().min(2, "Name must be at least 2 characters"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,20}$/, "Enter a valid phone number")
    .or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

type EditProfileDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: AuthProfile;
};

export function EditProfileDialog({
  open,
  onOpenChange,
  profile,
}: EditProfileDialogProps) {
  const { mutate: updateMe, isPending } = useUpdateMe();
  const setProfile = useAuthStore((s) => s.setProfile);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: profile.full_name, phone: profile.phone ?? "" },
  });

  // Keep the form in sync when the underlying profile or dialog visibility changes.
  useEffect(() => {
    if (open) {
      reset({ full_name: profile.full_name, phone: profile.phone ?? "" });
    }
  }, [open, profile.full_name, profile.phone, reset]);

  const onSubmit = (values: FormValues) => {
    updateMe(
      { full_name: values.full_name, phone: values.phone || null },
      {
        onSuccess: (updated) => {
          setProfile(updated);
          toast.success("Profile updated");
          onOpenChange(false);
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>
            Update your name and contact number.
          </DialogDescription>
        </DialogHeader>

        <form
          id="edit-profile-form"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <label htmlFor="full_name" className="text-sm font-medium">
              Full name
            </label>
            <Input
              id="full_name"
              className="h-10"
              aria-invalid={!!errors.full_name}
              {...register("full_name")}
            />
            {errors.full_name ? (
              <p className="text-xs text-destructive">
                {errors.full_name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phone" className="text-sm font-medium">
              Phone number
            </label>
            <Input
              id="phone"
              type="tel"
              placeholder="+251 911 123 456"
              className="h-10"
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
            {errors.phone ? (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            ) : null}
          </div>
        </form>

        <DialogFooter showCloseButton>
          <Button
            type="submit"
            form="edit-profile-form"
            size="lg"
            disabled={isPending}
          >
            {isPending ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
