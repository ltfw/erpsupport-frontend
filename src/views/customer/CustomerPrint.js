import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { useReactToPrint } from 'react-to-print'
import { Printer } from 'lucide-react'
import { convertLocalPathToUrl } from '../../utils/UrlConverter'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

// Print sheet styles: plain black on white, so screen and paper look the same
const cell = 'border border-neutral-400 p-1.5 align-top'
const cellCenter = `${cell} text-center`
const cellFlex = `${cell} flex justify-between [&>span]:w-1/2`

const CustomerPrint = () => {
  const { id } = useParams()
  const [data, setData] = useState([])
  const contentRef = useRef(null)
  const [isReady, setIsReady] = useState(false)
  // const {
  //   register,
  //   handleSubmit,
  //   reset,
  //   formState: { errors },
  // } = useForm()

  useEffect(() => {
    axios.get(`${ENDPOINT_URL}customers/${id}`).then((res) => {
      setData(res.data)
      // reset(res.data)
    })
  }, [])

  useEffect(() => {
    // Set isReady to true once the component is mounted and ref is assigned
    if (contentRef) {
      setIsReady(true)
    }
  }, [])

  const handlePrint = useReactToPrint({
    contentRef: contentRef,
    documentTitle: 'Customer_Validation_Form',
    pageStyle: `
      @page {
        size: A4;
        margin: 1cm;
      }
      body {
        font-size: 8pt !important;
      }
      .table, .table th, .table td {
        font-size: 8pt !important;
      }
      .table {
        border-collapse: collapse;
        width: 100%;
      }
      .table th, .table td {
        padding: 5px;
      }
      @media print {
        .avoid-page-break {
          break-inside: avoid;
          page-break-inside: avoid; /* for compatibility */
        }
      }
    `,
    onBeforeGetContent: () => {
      if (!contentRef) {
        console.warn('Print content is not available.')
        return Promise.reject('No content to print')
      }
      return Promise.resolve()
    },
    onPrintError: (errorLocation, error) => {
      console.error('Print error:', errorLocation, error)
      alert('Failed to print. Please try again.')
    },
  })

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Form Customers</CardTitle>
          <CardAction>
            <Button onClick={handlePrint} disabled={!isReady}>
              Print
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div ref={contentRef} data-slot="print-sheet" className="bg-white p-4 text-black">
            <div className="grid grid-cols-12 items-start gap-4">
              <div className="col-span-2">
                <img src="/img/logo-sdl.png" alt="Logo" height={50} style={{ height: 50 }} />
              </div>
              <div className="col-span-8 text-center">
                <h4 className="mb-2 text-2xl font-semibold">FORM VALIDASI CUSTOMER</h4>
                <h5 className="mb-2 text-xl font-semibold">PT SATORIA DISTRIBUSI LESTARI</h5>
              </div>
              <div className="col-span-2 flex flex-col text-right" style={{ fontSize: '0.5rem' }}>
                <span>No 22009-02</span>
                <span>No Revisi 000</span>
              </div>
            </div>
            <div className="mt-4">
              <table className="table w-full border-collapse [&_tbody_tr:nth-child(odd)]:bg-neutral-100">
                <thead>
                  <tr>
                    <th className={`${cellCenter} font-bold`} style={{ width: '5%' }}>
                      No
                    </th>
                    <th className={`${cellCenter} font-bold`} style={{ width: '25%' }}>
                      MASTER DATA TYPE
                    </th>
                    <th className={`${cellCenter} font-bold`}>INFO</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={3} className={cell}>
                      <strong>Customer</strong>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>1</td>
                    <td className={cell}>Kode Customer*</td>
                    <td className={cell}>{data.customer?.KodeLgn ?? ''}</td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>2</td>
                    <td className={cell}>Nama Customer</td>
                    <td
                      className={cell}
                    >{`${data.customer?.NamaLgn ?? ''}, ${data.customer?.BusinessEntityName ?? ''}`}</td>
                  </tr>

                  <tr>
                    <td className={cellCenter}>3</td>
                    <td className={cell}>Kode Farma</td>
                    <td className={cell}>{data.customer?.NomorLgnBpom ?? ''}</td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>4</td>
                    <td className={cell}>Kode Alkes</td>
                    <td className={cell}>{data.customer?.NomorLgnKemenkes ?? ''}</td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>5</td>
                    <td colSpan={2} className={cell}>
                      Customer Address
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>a. Alamat</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Alamat1 ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>b. Regency / Kabupaten</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Regency ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>c. Province</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Province ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>d. Kode Pos</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.KodePos ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>e. Kode Negara</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.CountryCode ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>6</td>
                    <td colSpan={2} className={cell}>
                      Teritory
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>a. Wilayah*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.KodeWil ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>b. Rayon*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.rayonCustomer?.RayonCode ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>c. Branch / Site*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.NamaDept ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>d. District / Kecamatan*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.District ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>e. Village / Kelurahan*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Village ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className={cell}>
                      <strong>Billing</strong>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>7</td>
                    <td className={cell}>Group Customer</td>
                    <td className={cellFlex}>
                      <span>
                        Lama : {data.customerGroup?.CustomerGroupCode ?? ''} (
                        {data.customerGroup?.CustomerGroupName ?? ''})
                      </span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>8</td>
                    <td className={cell}>Badan Usaha</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.businessEntity?.BusinessEntityName ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>9</td>
                    <td className={cell}>Kode Transaksi Pajak*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.TaxTransactionCode ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>10</td>
                    <td className={cell}>No NPWP</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Npwp ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>11</td>
                    <td className={cell}>Nama Customer Induk*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.CustomerIndukNama ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>12</td>
                    <td colSpan={2} className={cell}>
                      Informasi NPWP Customer
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>a. Nama NPWP*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.NpwpOwner ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>b. Alamat NPWP*</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.AlamatPajak ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>c. Telepon* </td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Telepon ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}></td>
                    <td className={cell}>d. NITKU*</td>
                    <td
                      className={cell}
                    >{`${data.customer?.Npwp ?? ''}${data.customer?.TkuId ?? ''}`}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} className={cell}>
                      <strong>Contact</strong>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>13</td>
                    <td className={cell}>Nama Kontak</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.NamaPemilik ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>14</td>
                    <td className={cell}>Contact Person</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.HubungDengan ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>15</td>
                    <td className={cell}>Jabatan</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Jabatan ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>16</td>
                    <td className={cell}>Email</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Email ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>17</td>
                    <td className={cell}>Telepon</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Telepon ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  <tr>
                    <td className={cellCenter}>18</td>
                    <td className={cell}>Fax</td>
                    <td className={cellFlex}>
                      <span>Lama : {data.customer?.Nofax ?? ''}</span>
                      <span>Baru :</span>
                    </td>
                  </tr>
                  {(data.legalitasOutlet ?? []).some((item) => item.PermissionTitleCode == 1) && (
                    <tr>
                      <td colSpan={3} className={cell}>
                        <strong>
                          Surat Izin Customer (Diisi sesuai tipe customer group) melampirkan
                          Fotocopy document
                        </strong>
                      </td>
                    </tr>
                  )}
                  {(data.legalitasOutlet ?? [])
                    .filter((item) => item.PermissionTitleCode == 1)
                    .map((item, index) => (
                      <tr key={index}>
                        <td className={cell}></td>
                        <td className={cell}>
                          {index + 1}. {item.CustomerGroupMasterPermissionName}
                        </td>
                        <td className={cellFlex}>
                          <span>
                            Lama : {item.PermissionValue}
                            {item.IsUseExpiredDate === true && (
                              <span style={{ display: 'block' }}>
                                Tgl Expired : {item.tglExpired}
                              </span>
                            )}
                            {item.IsUploadFile === true && (
                              <span style={{ display: 'block' }}>
                                <img
                                  src={convertLocalPathToUrl(item.FilePath)}
                                  alt=""
                                  style={{ maxWidth: '200px' }}
                                />
                              </span>
                            )}
                          </span>
                          <span>Baru :</span>
                        </td>
                      </tr>
                    ))}
                  {(data.legalitasOutlet ?? []).some((item) => item.PermissionTitleCode == 2) && (
                    <tr>
                      <td colSpan={3} className={cell}>
                        <strong>Legalitas Penanggung Jawab</strong>
                      </td>
                    </tr>
                  )}
                  {(data.legalitasOutlet ?? [])
                    .filter((item) => item.PermissionTitleCode == 2)
                    .map((item, index) => (
                      <tr key={index}>
                        <td className={cell}></td>
                        <td className={cell}>
                          {index + 1}. {item.CustomerGroupMasterPermissionName}
                        </td>
                        <td className={cellFlex}>
                          <span>
                            Lama : {item.PermissionValue}
                            {item.IsUseExpiredDate === true && (
                              <span style={{ display: 'block' }}>
                                Tgl Expired : {item.tglExpired}
                              </span>
                            )}
                            {item.IsUploadFile === true && (
                              <span style={{ display: 'block' }}>
                                <img
                                  src={convertLocalPathToUrl(item.FilePath)}
                                  alt=""
                                  style={{ maxWidth: '200px' }}
                                />
                              </span>
                            )}
                          </span>
                          <span>Baru :</span>
                        </td>
                      </tr>
                    ))}
                  {(data.legalitasOutlet ?? []).some((item) => item.PermissionTitleCode == 3) && (
                    <tr>
                      <td colSpan={3} className={cell}>
                        <strong>Legalitas Asisten / Pendamping Penanggung Jawab 1</strong>
                      </td>
                    </tr>
                  )}
                  {(data.legalitasOutlet ?? [])
                    .filter((item) => item.PermissionTitleCode == 3)
                    .map((item, index) => (
                      <tr key={index}>
                        <td className={cell}></td>
                        <td className={cell}>
                          {index + 1}. {item.CustomerGroupMasterPermissionName}
                        </td>
                        <td className={cellFlex}>
                          <span>
                            Lama : {item.PermissionValue}
                            {item.IsUseExpiredDate === true && (
                              <span style={{ display: 'block' }}>
                                Tgl Expired : {item.tglExpired}
                              </span>
                            )}
                            {item.IsUploadFile === true && (
                              <span style={{ display: 'block' }}>
                                <img
                                  src={convertLocalPathToUrl(item.FilePath)}
                                  alt=""
                                  style={{ maxWidth: '200px' }}
                                />
                              </span>
                            )}
                          </span>
                          <span>Baru :</span>
                        </td>
                      </tr>
                    ))}
                  {(data.legalitasOutlet ?? []).some((item) => item.PermissionTitleCode == 4) && (
                    <tr>
                      <td colSpan={3} className={cell}>
                        <strong>Legalitas Pemilik / Pimpinan</strong>
                      </td>
                    </tr>
                  )}
                  {(data.legalitasOutlet ?? [])
                    .filter((item) => item.PermissionTitleCode == 4)
                    .map((item, index) => (
                      <tr key={index}>
                        <td className={cell}></td>
                        <td className={cell}>
                          {index + 1}. {item.CustomerGroupMasterPermissionName}
                        </td>
                        <td className={cellFlex}>
                          <span>
                            Lama : {item.PermissionValue}
                            {item.IsUseExpiredDate === true && (
                              <span style={{ display: 'block' }}>
                                Tgl Expired : {item.tglExpired}
                              </span>
                            )}
                            {item.IsUploadFile === true && (
                              <span style={{ display: 'block' }}>
                                <img
                                  src={convertLocalPathToUrl(item.FilePath)}
                                  alt=""
                                  style={{ maxWidth: '200px' }}
                                />
                              </span>
                            )}
                          </span>
                          <span>Baru :</span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="avoid-page-break mt-12 flex gap-4">
              <div className="w-1/6">
                <span className="italic">*) diisi petugas</span>
              </div>
              <div className="ml-auto w-1/2">
                <div className="flex flex-col border border-neutral-400 p-4">
                  <span>Verifikasi oleh SPV :</span>
                  <span>
                    <input type="checkbox" /> Via Telfon tanggal* _________________
                  </span>
                  <span>
                    <input type="checkbox" /> Kunjungan Langsung tanggal* _________________
                  </span>
                  <span>
                    <input type="checkbox" /> Informasi dari Outlet sejak* _________________
                  </span>
                  <span className="italic">*) Ceklis sesuai kegiatan yang dilakukan</span>
                </div>
              </div>
            </div>
            <div className="avoid-page-break flex justify-around" style={{ paddingTop: '100px' }}>
              <div className="flex w-1/4 flex-col text-center">
                <span>(_________________________)</span>
                <span>Penanggung Jawab Outlet</span>
                <span>*Nama Jelas, Cap, dan TTD</span>
              </div>
              <div className="flex w-1/4 flex-col text-center">
                <span>(_________________________)</span>
                <span>Apoteker Penanggung Jawab</span>
                <span>PT Satoria Distribusi Lestari</span>
              </div>
              <div className="flex w-1/4 flex-col text-center">
                <span>(_________________________)</span>
                <span>SPV Salesman</span>
                <span>PT Satoria Distribusi Lestari</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString()}</p>
      <Button
        className="fixed right-8 bottom-8 z-50 size-14 rounded-full shadow-lg"
        onClick={handlePrint}
        disabled={!isReady}
        aria-label="Print"
        title="Print"
      >
        <Printer aria-hidden="true" className="size-5" />
      </Button>
    </div>
  )
}

export default CustomerPrint
