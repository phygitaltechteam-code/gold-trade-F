import React, {useState} from 'react';
import {useNavigate} from '@tanstack/react-router';
import {FormProvider, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import GenericInputField from '@/components/Forms/Input/GenericInputField';
import {useAddMasterBrokersBroker} from '@/lib/api/masterpanelapi/brokerapi';

const BrokerSchema = z.object({
  fullname: z.string().trim().min(1, 'Full name is required'),
  phoneNumber: z
    .string()
    .regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  area: z.string().trim().min(1, 'Area is required'),
  commission: z.coerce
    .number({invalid_type_error: 'Commission must be a number'})
    .min(0, 'Commission cannot be negative')
    .max(100, 'Commission must be 100 or less'),
  traderLimit: z
    .string()
    .regex(/^[0-9]{0,6}$/, 'Trader limit must be a whole number'),
  aadharCardNumber: z
    .string()
    .regex(/^([0-9]{12})?$/, 'Aadhar number must be exactly 12 digits'),
});

type FormValues = z.infer<typeof BrokerSchema>;

const FILES = [
  {name: 'aadharCardF', label: 'Aadhar Card (Front)'},
  {name: 'panCard', label: 'PAN Card'},
] as const;

const AddBroker = () => {
  const navigate = useNavigate();
  const addBroker = useAddMasterBrokersBroker();
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [fileError, setFileError] = useState('');
  const methods = useForm<FormValues>({
    resolver: zodResolver(BrokerSchema),
    defaultValues: {
      fullname: '',
      phoneNumber: '',
      password: '',
      area: '',
      commission: 0,
      traderLimit: '',
      aadharCardNumber: '',
    },
  });

  const goBack = () => navigate({to: '/masterbroker/brokers'});

  const handleFile = (name: string, file?: File) => {
    if (file && !['image/jpeg', 'image/png'].includes(file.type)) {
      setFileError('Please upload a JPEG or PNG image');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setFileError('Image size should be less than 5MB');
      return;
    }
    setFileError('');
    setFiles((prev) => ({...prev, [name]: file}));
  };

  const onSubmit = async (values: FormValues) => {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) =>
      formData.append(key, String(value)),
    );
    formData.append('email', `${values.phoneNumber}@gmail.com`);
    FILES.forEach(({name}) => {
      const file = files[name];
      if (file) formData.append(name, file);
    });

    try {
      await addBroker.mutateAsync(formData);
      goBack();
    } catch {
      // The hook already shows the error
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6">
      <div className="mx-auto max-w-4xl rounded-lg bg-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg bg-gradient-to-r from-orange-500 to-red-500 p-4 sm:p-6">
          <h1 className="text-xl font-bold text-white sm:text-2xl">
            Add Broker
          </h1>
          <button
            type="button"
            onClick={goBack}
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-orange-500"
          >
            Back to List
          </button>
        </div>

        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit(onSubmit)}
            className="p-4 sm:p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              <GenericInputField
                name="fullname"
                label="Full Name"
                required
                placeholder="Enter full name"
              />
              <GenericInputField
                name="phoneNumber"
                label="Phone Number"
                type="tel"
                required
                maxLength={10}
                placeholder="Enter 10-digit phone number"
              />
              <GenericInputField
                name="password"
                label="Password"
                type="password"
                required
                placeholder="Enter password (min 6 characters)"
              />
              <GenericInputField
                name="area"
                label="Area"
                required
                placeholder="Enter area"
              />
              <div>
                <GenericInputField
                  name="commission"
                  label="Commission (%)"
                  type="text"
                  required
                  placeholder="e.g. 0.03"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Charged to this broker&apos;s traders on top of your own
                  commission.
                </p>
              </div>
              <div>
                <GenericInputField
                  name="traderLimit"
                  label="Trader Limit (Optional)"
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 10"
                />
                <p className="mt-1 text-xs text-slate-500">
                  How many traders this broker can add. Leave empty for no
                  limit.
                </p>
              </div>
              <GenericInputField
                name="aadharCardNumber"
                label="Aadhar Card Number (Optional)"
                maxLength={12}
                placeholder="Enter 12-digit Aadhar number"
              />
              {FILES.map(({name, label}) => (
                <div key={name}>
                  <label
                    htmlFor={name}
                    className="mb-2.5 block text-black dark:text-white"
                  >
                    {label} (Optional)
                  </label>
                  <input
                    id={name}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => handleFile(name, e.target.files?.[0])}
                    className="w-full text-sm"
                  />
                </div>
              ))}
            </div>
            {fileError && (
              <p className="mt-3 text-sm text-red-500">{fileError}</p>
            )}
            <div className="mt-8 flex justify-end">
              <button
                type="submit"
                disabled={addBroker.isPending}
                className="rounded-lg bg-gradient-to-r from-orange-500 to-red-500 px-8 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {addBroker.isPending ? 'Submitting...' : 'Add Broker'}
              </button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
};

export default AddBroker;
