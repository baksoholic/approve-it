<?php

namespace App\Services;

use App\Models\Form;
use Illuminate\Support\Str;

class FormService
{
    /**
     * Synchronize form fields.
     */
    public function syncFields(Form $form, array $fieldsData): void
    {
        $existingFieldIds = $form->fields()->pluck('id')->toArray();
        $processedFieldIds = [];

        foreach ($fieldsData as $index => $data) {
            $fieldId = isset($data['id']) && is_numeric($data['id']) ? (int) $data['id'] : null;

            // Extract and clean settings
            $settings = $this->extractFieldSettings($data);

            $payload = [
                'label' => $data['label'],
                'type' => $data['type'],
                'options' => $data['options'] ?? null,
                'required' => $data['required'] ?? false,
                'order' => $index + 1,
                'settings' => !empty($settings) ? $settings : null,
            ];

            if ($fieldId && in_array($fieldId, $existingFieldIds)) {
                // Update existing
                $form->fields()->where('id', $fieldId)->update($payload);
                $processedFieldIds[] = $fieldId;
            } else {
                // Create new
                $payload['name'] = Str::slug($data['label']) . '_' . $index . '_' . time();
                $newField = $form->fields()->create($payload);
                $processedFieldIds[] = $newField->id;
            }
        }

        // Delete fields not in the request
        $form->fields()->whereNotIn('id', $processedFieldIds)->delete();
    }

    /**
     * Synchronize form approvers.
     */
    public function syncApprovers(Form $form, array $approversData): void
    {
        $existingApproverIds = $form->approvers()->pluck('id')->toArray();
        $processedApproverIds = [];

        foreach ($approversData as $index => $data) {
            $approverId = isset($data['id']) && is_numeric($data['id']) ? (int) $data['id'] : null;

            $payload = [
                'user_id' => $data['user_id'],
                'order' => $data['order'] ?? ($index + 1),
            ];

            if ($approverId && in_array($approverId, $existingApproverIds)) {
                $form->approvers()->where('id', $approverId)->update($payload);
                $processedApproverIds[] = $approverId;
            } else {
                $newApprover = $form->approvers()->create($payload);
                $processedApproverIds[] = $newApprover->id;
            }
        }

        // Delete approvers not in the request
        $form->approvers()->whereNotIn('id', $processedApproverIds)->delete();
    }

    /**
     * Extract field settings from raw data.
     */
    private function extractFieldSettings(array $data): array
    {
        $settings = [
            'multipleSelection' => filter_var($data['multipleSelection'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'selectionType' => $data['selectionType'] ?? 'unlimited',
            'exactNumber' => isset($data['exactNumber']) ? (int) $data['exactNumber'] : null,
            'rangeMin' => isset($data['rangeMin']) ? (int) $data['rangeMin'] : null,
            'rangeMax' => isset($data['rangeMax']) ? (int) $data['rangeMax'] : null,
            'randomize' => filter_var($data['randomize'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'hasOtherOption' => filter_var($data['hasOtherOption'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'minLength' => isset($data['minLength']) ? (int) $data['minLength'] : null,
            'maxLength' => isset($data['maxLength']) ? (int) $data['maxLength'] : null,
            'minNumber' => isset($data['minNumber']) ? (float) $data['minNumber'] : null,
            'maxNumber' => isset($data['maxNumber']) ? (float) $data['maxNumber'] : null,
            'showTime' => filter_var($data['showTime'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'dateFormat' => $data['dateFormat'] ?? null,
        ];

        return array_filter($settings, fn($value) => !is_null($value));
    }
}
