import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { useForm } from 'react-hook-form'
import { File } from 'lucide-react'
import { convertLocalPathToUrl } from '../../utils/UrlConverter'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldLabel,
  FieldSet,
} from '@/components/ui/field'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const CustomerEdit = () => {
  const { id } = useParams()
  const [data, setData] = useState([])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const onSubmit = (data) => {
    console.log('Form Submitted:', data)
    // You can send `data` to an API here
  }

  useEffect(() => {
    axios.get(`${ENDPOINT_URL}customers/${id}`).then((res) => {
      setData(res.data)
      reset(res.data)
    })
  }, [])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <CardHeader className="border-b">
            <CardTitle>Form Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Customer</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="CustomerId">Kode Customer</FieldLabel>
                    <Input id="CustomerId" value={data.customer?.KodeLgn ?? ''} disabled />
                  </Field>
                  <Field
                    className="min-w-0"
                    data-invalid={errors.customer?.NamaLgn ? true : undefined}
                  >
                    <FieldLabel htmlFor="NamaLgn">Nama Customer</FieldLabel>
                    <Input
                      id="NamaLgn"
                      aria-invalid={errors.customer?.NamaLgn ? true : undefined}
                      {...register('customer.NamaLgn')}
                    />
                    <FieldError errors={[errors.customer?.NamaLgn]} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="NomorLgnBpom">Kode Farma</FieldLabel>
                    <Input id="NomorLgnBpom" {...register('customer.NomorLgnBpom')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="NomorLgnKemenkes">Kode Alkes</FieldLabel>
                    <Input id="NomorLgnKemenkes" {...register('customer.NomorLgnKemenkes')} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Customer Address</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Alamat1">Alamat</FieldLabel>
                    <Input id="Alamat1" {...register('customer.Alamat1')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Province">Province</FieldLabel>
                    <Input id="Province" {...register('customer.Province')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Regency">Regency</FieldLabel>
                    <Input id="Regency" {...register('customer.Regency')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="KodePos">KodePos</FieldLabel>
                    <Input id="KodePos" {...register('customer.KodePos')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="CountryCode">CountryCode</FieldLabel>
                    <Input id="CountryCode" {...register('customer.CountryCode')} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Teritory</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="KodeWil">Wilayah</FieldLabel>
                    <Input id="KodeWil" {...register('customer.KodeWil')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Rayon">Rayon</FieldLabel>
                    <Input id="Rayon" {...register('rayonCustomer.RayonCode')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Cabang">Branch/Site</FieldLabel>
                    <Input id="Cabang" {...register('customer.KodeDept')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="District">Wide Teritory</FieldLabel>
                    <Input id="District" {...register('customer.District')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Village">Teritory</FieldLabel>
                    <Input id="Village" {...register('customer.Village')} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend>Billing</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="CustomerGroup">Group Customer</FieldLabel>
                    <Input id="CustomerGroup" {...register('customerGroup.CustomerGroupName')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="TaxLiability">Tax Liability*</FieldLabel>
                    <Input id="TaxLiability" {...register('customer.TaxTransactionCode')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="TaxId">Tax ID (NPWP)</FieldLabel>
                    <Input id="TaxId" {...register('customer.Npwp')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="BillToAccount">Bill to Account*</FieldLabel>
                    <Input id="BillToAccount" {...register('customer.CustomerIndukNama')} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend variant="label">Informasi NPWP Customer</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="NpwpName">Nama pada NPWP*</FieldLabel>
                    <Input id="NpwpName" {...register('customer.NpwpName')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Address">Alamat*</FieldLabel>
                    <Input id="Address" {...register('customer.AlamatPajak')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Phone">Telepon*</FieldLabel>
                    <Input id="Phone" {...register('customer.Telepon')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Nitku">NITKU*</FieldLabel>
                    <Input
                      id="Nitku"
                      value={`${data.customer?.Npwp || ''}${data.customer?.TkuId || ''}`}
                      disabled
                    />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend>Contact</FieldLegend>
                <FieldGroup className="grid gap-4 md:grid-cols-2">
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="ContactName">Nama</FieldLabel>
                    <Input id="ContactName" {...register('customer.NamaPemilik')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="JobTitle">Function/Jabatan</FieldLabel>
                    <Input id="JobTitle" {...register('customer.Profesi')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Email">Email</FieldLabel>
                    <Input id="Email" {...register('customer.Email')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Phone">Telpon/HP</FieldLabel>
                    <Input id="Phone" {...register('customer.Telepon')} />
                  </Field>
                  <Field className="min-w-0">
                    <FieldLabel htmlFor="Fax">Fax</FieldLabel>
                    <Input id="Fax" {...register('customer.Nofax')} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSet>
                <FieldLegend>Legalitas Outlet / Surat Izin Customer</FieldLegend>
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader className="bg-muted/60">
                      <TableRow>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          No
                        </TableHead>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Syarat
                        </TableHead>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Keterangan
                        </TableHead>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Tgl Expired
                        </TableHead>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Upload File
                        </TableHead>
                        <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Preview
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data.legalitasOutlet ?? [])
                        .filter((item) => item.PermissionTitleCode == 1)
                        .map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="tabular-nums">{index + 1}</TableCell>
                            <TableCell className="whitespace-normal">
                              {item.CustomerGroupMasterPermissionName}
                            </TableCell>
                            <TableCell>
                              <Input
                                id="Fax"
                                {...register(`legalitasOutlet.${index}.PermissionValue`)}
                                className="h-8"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                id="Fax"
                                {...register(`legalitasOutlet.${index}.tglExpired`)}
                                className="h-8"
                                type="date"
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Button type="button" size="icon-sm" aria-label="Upload File">
                                <File aria-hidden="true" />
                              </Button>
                            </TableCell>
                            <TableCell>
                              <img
                                src={convertLocalPathToUrl(item.FilePath)}
                                alt=""
                                className="max-h-24 max-w-40 rounded-md object-contain"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </FieldSet>
            </FieldGroup>
          </CardContent>
          <CardFooter className="justify-end border-t">
            <Button type="submit">Update Data</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

export default CustomerEdit
